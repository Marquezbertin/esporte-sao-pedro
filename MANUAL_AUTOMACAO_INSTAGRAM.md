# Manual: Automação Instagram → Notícias (Esporte São Pedro 2027)

Este guia reúne tudo o que você precisa configurar para que novos posts do Instagram do **Esporte São Pedro** sejam convertidos em notícias e salvos no Supabase automaticamente, **com custo zero**, usando **GitHub Actions**.

---

## Visão Geral do Fluxo

1. O **GitHub Actions** roda automaticamente (ex.: a cada 2 horas).
2. Um script busca os posts recentes da sua conta via **Instagram Graph API**.
3. Para cada post novo (que ainda não foi importado), o script envia a legenda para a **API do Google Gemini**, que gera:
   - Título jornalístico
   - Texto formatado em notícia
   - Categoria/esporte
4. O script salva a notícia na tabela `portal_data` (chave `noticias`) no **Supabase** (como rascunho ou publicada).

---

## Parte 1: Pré-requisitos na Meta (Instagram + Facebook)

Para usar a API oficial gratuita da Meta, sua conta precisa atender a estes requisitos:

1. **Conta Profissional no Instagram**:
   - No app do Instagram, sua conta precisa estar configurada como **Profissional** (Comercial ou Criador de Conteúdo).
2. **Página do Facebook vinculada**:
   - A conta do Instagram precisa estar vinculada a uma **Página do Facebook** que você administra.
3. **App no Meta for Developers**:
   - Acesse [developers.facebook.com](https://developers.facebook.com/) e crie um App (tipo *Business* / *Empresa*).
   - Adicione o produto **Instagram Graph API** (ou **Instagram**).
   - No **Graph API Explorer**, gere um token com as permissões:
     - `instagram_basic`
     - `pages_show_list`
     - `pages_read_engagement`
   - Converta o token curto em um **Token de Longa Duração** (60 dias) — ou configure um App em modo *Live* com token de sistema no Business Manager para não expirar a cada 60 dias.
   - Consulte o endpoint `me/accounts` e depois `<PAGE_ID>?fields=instagram_business_account` para obter o seu **`IG_USER_ID`**.

> [!NOTE]
> Guarde esses dois valores:
> - `IG_USER_ID`
> - `IG_ACCESS_TOKEN`

---

## Parte 2: Chaves do Gemini e do Supabase

1. **Google Gemini (`GEMINI_API_KEY`)**:
   - Acesse [aistudio.google.com](https://aistudio.google.com/) e gere uma chave de API gratuita (`Create API Key`).
2. **Supabase (`SUPABASE_URL` e `SUPABASE_SERVICE_ROLE_KEY`)**:
   - No painel do seu projeto no Supabase, vá em **Project Settings → API**.
   - Copie a **URL** do projeto (`https://cyihlqyhefdwypkzvztj.supabase.co`).
   - Copie a **`service_role` key** (secreta). Ela permite que o script do GitHub Actions grave na tabela `portal_data` mesmo com o RLS ativado.

> [!CAUTION]
> Nunca cole a `service_role` key no código público (`supabase.js`, `app.js`, etc.). Ela deve ficar **apenas** nos **Secrets** do GitHub.

---

## Parte 3: Configurar os Secrets no GitHub

No seu repositório `Marquezbertin/esporte-sao-pedro`:

1. Vá em **Settings → Secrets and variables → Actions**.
2. Clique em **New repository secret** e crie estes 5 segredos:
   - `IG_USER_ID`
   - `IG_ACCESS_TOKEN`
   - `GEMINI_API_KEY`
   - `SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`

---

## Parte 4: Criar o Script e o Workflow no Repositório

Quando for ativar a automação, crie os dois arquivos abaixo no repositório:

### 1. Workflow: `.github/workflows/sync-instagram.yml`

```yaml
name: Sincronizar Instagram para Noticias

on:
  schedule:
    - cron: '0 */2 * * *' # Roda a cada 2 horas (UTC)
  workflow_dispatch:      # Permite rodar manualmente pela aba Actions

jobs:
  sync:
    runs-on: ubuntu-latest
    steps:
      - name: Baixar repositorio
        uses: actions/checkout@v4

      - name: Configurar Python
        uses: actions/setup-python@v5
        with:
          python-version: '3.11'

      - name: Instalar dependencias
        run: pip install requests

      - name: Executar sincronizacao
        env:
          IG_USER_ID: ${{ secrets.IG_USER_ID }}
          IG_ACCESS_TOKEN: ${{ secrets.IG_ACCESS_TOKEN }}
          GEMINI_API_KEY: ${{ secrets.GEMINI_API_KEY }}
          SUPABASE_URL: ${{ secrets.SUPABASE_URL }}
          SUPABASE_SERVICE_ROLE_KEY: ${{ secrets.SUPABASE_SERVICE_ROLE_KEY }}
        run: python scripts/sync_instagram.py
```

### 2. Script: `scripts/sync_instagram.py`

```python
import json
import os
import uuid
from datetime import datetime, timezone
import requests

IG_USER_ID = os.environ["IG_USER_ID"]
IG_ACCESS_TOKEN = os.environ["IG_ACCESS_TOKEN"]
GEMINI_API_KEY = os.environ["GEMINI_API_KEY"]
SUPABASE_URL = os.environ["SUPABASE_URL"].rstrip("/")
SUPABASE_KEY = os.environ["SUPABASE_SERVICE_ROLE_KEY"]

HEADERS_SUPA = {
    "apikey": SUPABASE_KEY,
    "Authorization": f"Bearer {SUPABASE_KEY}",
    "Content-Type": "application/json",
}


def get_portal_key(key_name: str):
    url = f"{SUPABASE_URL}/rest/v1/portal_data?key=eq.{key_name}&select=value"
    r = requests.get(url, headers=HEADERS_SUPA, timeout=20)
    r.raise_for_status()
    rows = r.json()
    if not rows:
        return []
    val = rows[0].get("value")
    return json.loads(val) if isinstance(val, str) else (val or [])


def set_portal_key(key_name: str, data):
    url = f"{SUPABASE_URL}/rest/v1/portal_data"
    payload = {"key": key_name, "value": data}
    headers = {**HEADERS_SUPA, "Prefer": "resolution=merge-duplicates"}
    r = requests.post(url, headers=headers, json=payload, timeout=20)
    r.raise_for_status()


def fetch_instagram_posts(limit=5):
    url = f"https://graph.facebook.com/v21.0/{IG_USER_ID}/media"
    params = {
        "fields": "id,caption,media_type,media_url,thumbnail_url,permalink,timestamp",
        "limit": limit,
        "access_token": IG_ACCESS_TOKEN,
    }
    r = requests.get(url, params=params, timeout=20)
    r.raise_for_status()
    return r.json().get("data", [])


def gerar_noticia_com_gemini(caption: str):
    url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key={GEMINI_API_KEY}"
    prompt = (
        "Transforme a legenda abaixo de um post do Instagram do portal Esporte São Pedro "
        "em uma notícia curta e clara em português do Brasil.\n"
        "Responda APENAS em JSON válido com as chaves: "
        '{"titulo": "...", "corpo": "...", "categoria": "geral|futebol|volei|basquete|corrida|ciclismo|artes_marciais|radicais"}.\n\n'
        f"Legenda:\n{caption}"
    )
    body = {"contents": [{"parts": [{"text": prompt}]}]}
    r = requests.post(url, json=body, timeout=30)
    r.raise_for_status()
    text = r.json()["candidates"][0]["content"]["parts"][0]["text"]
    text = text.strip().removeprefix("```json").removeprefix("```").removesuffix("```").strip()
    return json.loads(text)


def main():
    posts = fetch_instagram_posts(limit=5)
    noticias = get_portal_key("noticias")
    if not isinstance(noticias, list):
        noticias = []

    ja_importados = {n.get("ig_id") for n in noticias if n.get("ig_id")}
    novas = 0

    for post in posts:
        ig_id = post.get("id")
        caption = (post.get("caption") or "").strip()
        if not ig_id or ig_id in ja_importados or not caption:
            continue

        imagem = post.get("media_url") or post.get("thumbnail_url") or ""
        try:
            ia = gerar_noticia_com_gemini(caption)
        except Exception as e:
            print(f"Erro no Gemini para post {ig_id}: {e}")
            continue

        noticias.insert(0, {
            "id": str(uuid.uuid4()),
            "ig_id": ig_id,
            "titulo": ia.get("titulo", "Novidade no Esporte São Pedro"),
            "conteudo": ia.get("corpo", caption),
            "categoria": ia.get("categoria", "geral"),
            "imagem": imagem,
            "fonte": post.get("permalink", "Instagram @esportesaopedro"),
            "autor": "Redação Esporte São Pedro",
            "status": "rascunho",  # Mude para "publicada" se quiser publicar direto
            "data": post.get("timestamp", datetime.now(timezone.utc).isoformat()),
        })
        novas += 1

    if novas > 0:
        set_portal_key("noticias", noticias)
        print(f"{novas} noticia(s) importada(s) como rascunho.")
    else:
        print("Nenhum post novo para importar.")


if __name__ == "__main__":
    main()
```

---

## Parte 5: Testar quando for colocar no ar

1. No GitHub, acesse a aba **Actions** do repositório.
2. Selecione **Sincronizar Instagram para Noticias**.
3. Clique em **Run workflow** para testar manualmente na hora.
4. Confira no painel Admin do seu site se as notícias apareceram em **Rascunhos**.
