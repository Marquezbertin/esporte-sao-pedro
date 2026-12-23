// ===== ESPORTE SAO PEDRO - Portal Esportivo =====
// Dados locais com localStorage | Zero backend | GitHub Pages

var SITE_BASE_URL = "https://marquezbertin.github.io/esporte-sao-pedro/";
var VAPID_PUBLIC_KEY = "BDqqP7TPzV7sdz9CqKa1JNNbDJQ1kFyVTRhGMWVy4gxy4_d-xGDk91PtkhpVQXAVhEjcbxhy1YCfxX4vHQpgTwA";

// ===== UTILIDADES =====
function esc(str) {
    if (!str) return "";
    return String(str).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

// Galeria de fotos inline (para noticias)
var _galeriaFotos = {};

function adicionarFotoGaleria(inputId, containerId) {
    if (!requireAdmin()) return;
    var input = document.getElementById(inputId);
    var url = input.value.trim();
    if (!url) return;

    if (!_galeriaFotos[containerId]) _galeriaFotos[containerId] = [];
    _galeriaFotos[containerId].push(url);
    input.value = "";
    renderGaleriaItems(containerId);
}

function removerFotoGaleria(containerId, index) {
    if (!requireAdmin()) return;
    if (!_galeriaFotos[containerId]) return;
    _galeriaFotos[containerId].splice(index, 1);
    renderGaleriaItems(containerId);
}

function renderGaleriaItems(containerId) {
    var container = document.getElementById(containerId);
    if (!container) return;
    var fotos = _galeriaFotos[containerId] || [];
    container.innerHTML = "";
    fotos.forEach(function (url, i) {
        container.innerHTML +=
            '<div class="galeria-thumb">' +
                '<img src="' + esc(url) + '" alt="Foto ' + (i + 1) + '" loading="lazy">' +
                '<button type="button" onclick="removerFotoGaleria(\'' + containerId + '\',' + i + ')">&times;</button>' +
            '</div>';
    });
}

function getGaleriaFotos(containerId) {
    return (_galeriaFotos[containerId] || []).slice();
}

function setGaleriaFotos(containerId, fotos) {
    _galeriaFotos[containerId] = (fotos || []).slice();
    renderGaleriaItems(containerId);
}

function richCmd(command) {
    document.execCommand(command, false, null);
}

function sanitizeHtml(html) {
    if (!html) return "";
    var tmp = document.createElement("div");
    tmp.innerHTML = html;
    var scripts = tmp.querySelectorAll("script,style,iframe,object,embed,svg");
    for (var i = 0; i < scripts.length; i++) scripts[i].remove();
    var all = tmp.querySelectorAll("*");
    for (var j = 0; j < all.length; j++) {
        var attrs = all[j].attributes;
        for (var k = attrs.length - 1; k >= 0; k--) {
            if (attrs[k].name.indexOf("on") === 0) all[j].removeAttribute(attrs[k].name);
            if (attrs[k].name === "href" || attrs[k].name === "xlink:href") {
                var val = (attrs[k].value || "").trim().toLowerCase();
                if (val.indexOf("javascript:") === 0) all[j].removeAttribute(attrs[k].name);
            }
        }
    }
    return tmp.innerHTML;
}

function stripHtml(html) {
    if (!html) return "";
    var tmp = document.createElement("div");
    tmp.innerHTML = html;
    return tmp.textContent || tmp.innerText || "";
}

function gerarId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2, 5);
}

function formatarData(dateStr) {
    if (!dateStr) return "";
    var d = new Date(dateStr + "T12:00:00");
    var meses = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];
    return d.getDate() + " " + meses[d.getMonth()] + " " + d.getFullYear();
}

function formatarDataCurta(dateStr) {
    if (!dateStr) return { dia: "--", mes: "---" };
    var d = new Date(dateStr + "T12:00:00");
    var meses = ["JAN", "FEV", "MAR", "ABR", "MAI", "JUN", "JUL", "AGO", "SET", "OUT", "NOV", "DEZ"];
    return { dia: d.getDate(), mes: meses[d.getMonth()] };
}

var CIDADES = {
    "sao-pedro": "Sao Pedro",
    "rio-das-pedras": "Rio das Pedras",
    "charqueada": "Charqueada",
    "piracicaba": "Piracicaba",
    "aguas-de-sao-pedro": "Aguas de Sao Pedro",
    "regiao": "Regiao"
};

function nomeCidade(id) {
    return CIDADES[id] || "Sao Pedro";
}

var MESES_FULL = ["Janeiro", "Fevereiro", "Marco", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];
var MESES_ABR = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];
var DIAS_SEMANA = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sab"];

// ===== HELPERS DE UX (Toast, Modal, Loading) =====
var _modalDeferred = null;

function showToast(msg, type) {
    type = type || "info";
    var container = document.getElementById("toastContainer");
    if (!container) return;
    var toast = document.createElement("div");
    toast.className = "toast " + type;
    var span = document.createElement("span");
    span.textContent = msg;
    toast.appendChild(span);
    container.appendChild(toast);
    setTimeout(function () {
        if (toast.parentNode) toast.parentNode.removeChild(toast);
    }, 3000);
}

function showToastSave(msg) { showToast(msg, "success"); }
function showToastErro(msg) { showToast(msg, "error"); }
function showToastAviso(msg) { showToast(msg, "warning"); }

function showConfirm(msg) {
    return new Promise(function (resolve) {
        _modalDeferred = { resolve: resolve, type: "confirm" };
        document.getElementById("confirmModalIcon").textContent = "\u26D4";
        document.getElementById("confirmModalTitle").textContent = "Confirmar";
        document.getElementById("confirmModalMessage").textContent = msg;
        document.getElementById("confirmModalForm").style.display = "none";
        document.getElementById("confirmModalForm").innerHTML = "";
        document.getElementById("confirmModalActions").style.display = "flex";
        document.getElementById("confirmModalConfirmBtn").textContent = "Confirmar";
        document.getElementById("confirmModalConfirmBtn").className = "btn btn-primary";
        document.getElementById("confirmModalCancelBtn").style.display = "";
        document.getElementById("confirmModal").classList.add("active");
        setTimeout(function () { document.getElementById("confirmModalConfirmBtn").focus(); }, 100);
    });
}

function showPrompt(label, value) {
    return new Promise(function (resolve) {
        _modalDeferred = { resolve: resolve, type: "prompt" };
        document.getElementById("confirmModalIcon").textContent = "\u270E";
        document.getElementById("confirmModalTitle").textContent = "Editar";
        document.getElementById("confirmModalMessage").textContent = "";
        document.getElementById("confirmModalForm").style.display = "block";
        document.getElementById("confirmModalForm").innerHTML =
            '<div class="modal-form-group">' +
                '<label class="modal-form-label">' + esc(label) + '</label>' +
                '<input type="text" id="promptInput" class="modal-form-input" value="' + esc(value || "") + '">' +
            '</div>';
        document.getElementById("confirmModalActions").style.display = "flex";
        document.getElementById("confirmModalConfirmBtn").textContent = "Salvar";
        document.getElementById("confirmModalConfirmBtn").className = "btn btn-primary";
        document.getElementById("confirmModalCancelBtn").style.display = "";
        document.getElementById("confirmModal").classList.add("active");
        setTimeout(function () { document.getElementById("promptInput").focus(); }, 150);
    });
}

function modalConfirm() {
    document.getElementById("confirmModal").classList.remove("active");
    if (!_modalDeferred) return;
    var d = _modalDeferred;
    _modalDeferred = null;
    if (d.type === "prompt") {
        var input = document.getElementById("promptInput");
        d.resolve(input ? input.value.trim() : null);
    } else {
        d.resolve(true);
    }
}

function modalCancel() {
    document.getElementById("confirmModal").classList.remove("active");
    if (!_modalDeferred) return;
    var d = _modalDeferred;
    _modalDeferred = null;
    d.resolve(d.type === "prompt" ? null : false);
}

function showLoading(msg) {
    document.getElementById("loadingText").textContent = msg || "Salvando...";
    document.getElementById("loadingOverlay").style.display = "flex";
}

function hideLoading() {
    document.getElementById("loadingOverlay").style.display = "none";
}

// ===== STORAGE (Supabase na nuvem + localStorage como cache) =====
function getData(key) {
    // Primeiro tenta do cache do Supabase (carregado no init)
    var cached = SupaDB.getCache()[key];
    if (cached !== undefined && cached !== null) return cached;
    // Fallback localStorage
    try { return JSON.parse(localStorage.getItem("esp_" + key) || "[]"); }
    catch (e) { return []; }
}

var _ultimoErroCloud = 0;

function avisarErroCloud() {
    if (!isAdmin()) return;
    var agora = Date.now();
    if (agora - _ultimoErroCloud < 60000) return;
    _ultimoErroCloud = agora;
    showToastErro("Nao foi possivel salvar no Supabase. Verifique conexao e permissao de admin.");
}

function setData(key, data) {
    var resultado = SupaDB.setItem(key, data);
    if (resultado && typeof resultado.then === "function") {
        resultado.then(function (ok) { if (ok === false) avisarErroCloud(); });
    }
}

async function saveData(key, data) {
    showLoading("Salvando...");
    try {
        var ok = await SupaDB.setItem(key, data);
        if (ok === false) avisarErroCloud();
    } finally {
        hideLoading();
    }
}

// ===== ESPORTES =====
var ESPORTES = [
    { id: "futebol", nome: "Futebol", icon: "\u26BD", cor: "#16a34a" },
    { id: "volei", nome: "Volei", icon: "\uD83C\uDFD0", cor: "#2563eb" },
    { id: "basquete", nome: "Basquete", icon: "\uD83C\uDFC0", cor: "#d97706" },
    { id: "corrida", nome: "Corrida", icon: "\uD83C\uDFC3", cor: "#db2777" },
    { id: "ciclismo", nome: "Ciclismo", icon: "\uD83D\uDEB4", cor: "#4f46e5" },
    { id: "artes-marciais", nome: "Artes Marciais", icon: "\uD83E\uDD4B", cor: "#dc2626" },
    { id: "skate-radicais", nome: "Skate e Radicais", icon: "\uD83D\uDEF9", cor: "#7c3aed" }
];

// ===== MODO ADMIN (Supabase Auth gratuito) =====
var _isAdmin = false;

function isAdmin() { return _isAdmin; }

function requireAdmin() {
    if (!isAdmin() || !SupaDB.isAuthenticated()) {
        showToastErro("Acesso restrito ao admin. Entre novamente para continuar.");
        loginAdmin();
        return false;
    }
    return true;
}

function aplicarEstadoAdmin(session, adminPermitido) {
    _isAdmin = !!(session && session.access_token && adminPermitido);
    document.body.classList.toggle("admin-mode", _isAdmin);
    if (_isAdmin) {
        setTimeout(function () { CloudUpload.init(); }, 300);
    }
}

window.onSupaAuthChange = function (session) {
    SupaDB.isAdminUser().then(function (adminPermitido) {
        aplicarEstadoAdmin(session, adminPermitido);
        renderPaginaAtual();
        atualizarLiveNav();
    });
};

function loginAdmin() {
    if (!window.supabase || !window.supabase.createClient) {
        showToastErro("Supabase nao carregou. Verifique sua conexao e recarregue a pagina.");
        return;
    }
    document.getElementById("adminModal").classList.add("active");
    document.getElementById("adminEmailInput").value = "";
    document.getElementById("adminSenhaInput").value = "";
    document.getElementById("adminError").style.display = "none";
    setTimeout(function () { document.getElementById("adminEmailInput").focus(); }, 100);
}

function confirmarLoginAdmin() {
    var email = document.getElementById("adminEmailInput").value.trim();
    var senha = document.getElementById("adminSenhaInput").value;
    var erro = document.getElementById("adminError");
    if (!email || !senha) {
        erro.textContent = "Digite e-mail e senha.";
        erro.style.display = "block";
        return;
    }

    erro.style.display = "none";
    SupaDB.signIn(email, senha).then(function (session) {
        return SupaDB.isAdminUser().then(function (adminPermitido) {
            if (!adminPermitido) {
                return SupaDB.signOut().then(function () {
                    throw new Error("Usuario sem permissao de admin.");
                });
            }
            aplicarEstadoAdmin(session, true);
            return session;
        });
    }).then(function () {
        fecharModalAdmin();
        renderPaginaAtual();
        atualizarLiveNav();
        CloudUpload.init();
    }).catch(function (err) {
        var msg = (err && err.message) ? err.message : "";
        var falhaRede = /Supabase|conexao|conexão|tempo limite|Failed to fetch|NetworkError|AbortError/i.test(msg);
        erro.textContent = falhaRede
            ? "Nao foi possivel conectar ao Supabase. Verifique sua conexao e tente novamente."
            : "Login nao autorizado. Confira e-mail, senha e permissao de admin.";
        erro.style.display = "block";
        document.getElementById("adminSenhaInput").value = "";
        document.getElementById("adminSenhaInput").focus();
    });
}

// ===== SEO: JSON-LD NewsArticle dinamico =====
function injetarNewsArticleJSONLD(noticias) {
    var items = [];
    var baseUrl = SITE_BASE_URL;
    noticias.forEach(function (n) {
        items.push({
            "@context": "https://schema.org",
            "@type": "NewsArticle",
            "headline": n.titulo || "",
            "datePublished": n.data || "",
            "description": stripHtml(n.corpo || "").substring(0, 200),
            "image": n.imagem || baseUrl + "og-image.svg",
            "author": { "@type": "Organization", "name": "Esporte Sao Pedro" },
            "publisher": { "@type": "Organization", "name": "Esporte Sao Pedro" },
            "mainEntityOfPage": { "@type": "WebPage", "@id": baseUrl + "#noticia-" + n.id }
        });
    });
    if (!items.length) return;
    var el = document.getElementById("jsonld-news");
    if (!el) {
        el = document.createElement("script");
        el.id = "jsonld-news";
        el.type = "application/ld+json";
        document.head.appendChild(el);
    }
    el.textContent = JSON.stringify(items);
}

// ===== SEO: RSS Feed =====
function gerarFeedRSS() {
    var noticias = getData("noticias");
    if (!noticias || !noticias.length) return;
    var publicadas = noticias.filter(function (n) {
        var st = n.status || (n.rascunho ? "rascunho" : "publicada");
        return st !== "rascunho" && st !== "revisao";
    }).slice(0, 20);
    var baseUrl = SITE_BASE_URL;
    var hoje = new Date().toISOString();
    var xml = '<?xml version="1.0" encoding="UTF-8"?>\n';
    xml += '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">\n';
    xml += '<channel>\n';
    xml += '  <title>Esporte Sao Pedro - Feed de Noticias</title>\n';
    xml += '  <link>' + baseUrl + '</link>\n';
    xml += '  <description>Portal esportivo de Sao Pedro/SP. Resultados, tabelas, artilheiros, calendario e noticias do esporte local.</description>\n';
    xml += '  <language>pt-br</language>\n';
    xml += '  <lastBuildDate>' + hoje + '</lastBuildDate>\n';
    xml += '  <atom:link href="' + baseUrl + 'feed.xml" rel="self" type="application/rss+xml"/>\n';
    publicadas.forEach(function (n) {
        var desc = stripHtml(n.corpo || "").substring(0, 300);
        xml += '  <item>\n';
        xml += '    <title>' + esc(n.titulo || "") + '</title>\n';
        xml += '    <link>' + baseUrl + '#noticia-' + n.id + '</link>\n';
        xml += '    <guid>' + baseUrl + '#noticia-' + n.id + '</guid>\n';
        xml += '    <pubDate>' + new Date(n.data).toUTCString() + '</pubDate>\n';
        xml += '    <description>' + esc(desc) + '</description>\n';
        xml += '    <category>' + esc(n.categoria || "") + '</category>\n';
        if (n.imagem) xml += '    <enclosure url="' + esc(n.imagem) + '" type="image/jpeg"/>\n';
        xml += '  </item>\n';
    });
    xml += '</channel>\n';
    xml += '</rss>';

    // Tentar salvar no Supabase Storage (bucket: rss, file: feed.xml)
    var supaCfg = SupaDB.getConfig();
    fetch(supaCfg.url + "/storage/v1/object/public/rss/feed.xml", {
        method: "PUT",
        headers: { "Content-Type": "application/xml", "apikey": supaCfg.key },
        body: xml
    }).catch(function () {});
}

function fecharModalAdmin() {
    document.getElementById("adminModal").classList.remove("active");
}

function logoutAdmin() {
    SupaDB.signOut().then(function () {
        aplicarEstadoAdmin(null, false);
        renderPaginaAtual();
        atualizarLiveNav();
    });
}

function checkAdminSession() {
    return SupaDB.initAuth().then(function (session) {
        return SupaDB.isAdminUser().then(function (adminPermitido) {
            aplicarEstadoAdmin(session, adminPermitido);
            return session;
        });
    });
}

function renderPaginaAtual() {
    var ativa = document.querySelector(".secao-page.active");
    if (ativa) {
        var id = ativa.id.replace("secao-", "");
        navegar(id, null);
    }
}

// ===== YOUTUBE EMBED HELPER =====
function extrairYoutubeId(url) {
    if (!url) return null;
    var match = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/|live\/))([a-zA-Z0-9_-]{11})/);
    return match ? match[1] : null;
}

function renderMidia(imagem, video, alt) {
    // Video do YouTube
    if (video) {
        var ytId = extrairYoutubeId(video);
        if (ytId) {
            return '<div class="news-card-video"><iframe src="https://www.youtube.com/embed/' + ytId + '" frameborder="0" allowfullscreen loading="lazy"></iframe></div>';
        }
        // Outro video (url direta)
        return '<div class="news-card-video"><video src="' + esc(video) + '" controls preload="metadata"></video></div>';
    }
    // Imagem
    if (imagem) {
        return '<div class="news-card-img"><img src="' + esc(imagem) + '" alt="' + esc(alt || "") + '" loading="lazy"></div>';
    }
    return '';
}

// ===== LIMPAR DADOS DEMO (forca limpeza v2) =====
function limparDadosDemo() {
    if (localStorage.getItem("esp_demo_cleaned_v2")) return;
    // Forcar remocao de TODOS os dados fake antigos
    var keys = ["esp_noticias","esp_resultados","esp_jogos","esp_classificacao_futebol","esp_classificacao_volei","esp_classificacao_basquete","esp_artilheiros","esp_atletas","esp_galeria"];
    keys.forEach(function (k) { localStorage.removeItem(k); });
    localStorage.removeItem("esp_demo_loaded");
    localStorage.removeItem("esp_demo_cleaned");
    localStorage.setItem("esp_demo_cleaned_v2", "1");
}

// ===== EDITAR ABA SOBRE =====
function getSobreTextos() {
    var cached = SupaDB.getCache()["sobre"];
    if (cached !== undefined) return cached;
    try { return JSON.parse(localStorage.getItem("esp_sobre") || "null"); }
    catch(e) { return null; }
}

async function salvarSobre() {
    if (!requireAdmin()) return;
    var t1 = document.getElementById("sobreTexto1");
    var t2 = document.getElementById("sobreTexto2");
    if (!t1 || !t2) return;
    showLoading("Salvando...");
    await SupaDB.setItem("sobre", { texto1: t1.innerHTML, texto2: t2.innerHTML });
    hideLoading();
    showToastSave("Textos da pagina Sobre salvos com sucesso!");
}

// ===== LOGO DO SITE =====
function carregarSiteLogo() {
    SupaDB.getItem("site_logo").then(function (data) {
        if (!data) return;
        // Compatibilidade: aceita string (url) ou objeto {url, size}
        var url = typeof data === "string" ? data : data.url;
        var size = (typeof data === "object" && data.size) ? data.size : 48;
        if (url) aplicarSiteLogo(url, size);
    });
}

function aplicarSiteLogo(url, size) {
    size = size || 48;
    var els = [
        { img: document.getElementById("siteLogo"), fallback: document.getElementById("siteLogoFallback") },
        { img: document.getElementById("siteLogoFooter"), fallback: document.getElementById("siteLogoFallbackFooter") }
    ];
    els.forEach(function (pair) {
        if (pair.img && url) {
            pair.img.src = url;
            pair.img.style.height = size + "px";
            pair.img.style.display = "block";
            if (pair.fallback) pair.fallback.style.display = "none";
        }
    });
    // Preview e controles no admin
    var preview = document.getElementById("siteLogoPreviewAdmin");
    if (preview && url) { preview.src = url; preview.style.display = "block"; }
    var input = document.getElementById("siteLogoUrl");
    if (input && url) input.value = url;
    var slider = document.getElementById("siteLogoSize");
    if (slider) slider.value = size;
    var label = document.getElementById("siteLogoSizeLabel");
    if (label) label.textContent = size;
}

function previewLogoSize(size) {
    var label = document.getElementById("siteLogoSizeLabel");
    if (label) label.textContent = size;
    var imgs = [document.getElementById("siteLogo"), document.getElementById("siteLogoFooter")];
    imgs.forEach(function (img) {
        if (img) img.style.height = size + "px";
    });
}

async function salvarSiteLogo() {
    if (!requireAdmin()) return;
    var url = document.getElementById("siteLogoUrl").value.trim();
    if (!url) return showToastAviso("Envie ou cole a URL de uma imagem primeiro.");
    var size = parseInt(document.getElementById("siteLogoSize").value) || 48;
    showLoading("Salvando...");
    await SupaDB.setItem("site_logo", { url: url, size: size });
    hideLoading();
    aplicarSiteLogo(url, size);
    showToastSave("Logo salvo com sucesso!");
}

async function removerSiteLogo() {
    if (!requireAdmin()) return;
    if (!await showConfirm("Remover o logo do site?")) return;
    showLoading("Removendo...");
    await SupaDB.removeItem("site_logo");
    hideLoading();
    var els = [
        { img: document.getElementById("siteLogo"), fallback: document.getElementById("siteLogoFallback") },
        { img: document.getElementById("siteLogoFooter"), fallback: document.getElementById("siteLogoFallbackFooter") }
    ];
    els.forEach(function (pair) {
        if (pair.img) { pair.img.src = ""; pair.img.style.display = "none"; }
        if (pair.fallback) pair.fallback.style.display = "block";
    });
    var preview = document.getElementById("siteLogoPreviewAdmin");
    if (preview) { preview.src = ""; preview.style.display = "none"; }
    document.getElementById("siteLogoUrl").value = "";
    document.getElementById("siteLogoSize").value = 48;
    document.getElementById("siteLogoSizeLabel").textContent = "48";
    carregarSiteLogo();
}

function renderSobreEditavel() {
    var saved = getSobreTextos();
    if (saved) {
        var t1 = document.getElementById("sobreTexto1");
        var t2 = document.getElementById("sobreTexto2");
        if (t1 && saved.texto1) t1.innerHTML = saved.texto1;
        if (t2 && saved.texto2) t2.innerHTML = saved.texto2;
    }
    if (isAdmin()) {
        var campos = document.querySelectorAll(".sobre-editavel");
        campos.forEach(function (el) {
            el.setAttribute("contenteditable", "true");
            el.classList.add("editavel-ativo");
        });
    }
}

// ===== TEMA CLARO/ESCURO =====

function toggleTema() {
    var body = document.body;
    var btn = document.getElementById("themeToggleBtn");
    body.classList.toggle("light-theme");
    var isLight = body.classList.contains("light-theme");
    localStorage.setItem("esp_tema", isLight ? "light" : "dark");
    if (btn) btn.innerHTML = isLight ? "&#9790;" : "&#9788;";
}

function carregarTema() {
    var tema = localStorage.getItem("esp_tema") || "dark";
    if (tema === "light") {
        document.body.classList.add("light-theme");
        var btn = document.getElementById("themeToggleBtn");
        if (btn) btn.innerHTML = "&#9790;";
    }
}

// ===== NOTIFICACOES PUSH =====

function urlBase64ToUint8Array(base64String) {
    var padding = "=".repeat((4 - base64String.length % 4) % 4);
    var base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
    try {
        var rawData = atob(base64);
        var outputArray = new Uint8Array(rawData.length);
        for (var i = 0; i < rawData.length; i++) outputArray[i] = rawData.charCodeAt(i);
        return outputArray;
    } catch (e) { return null; }
}

function inscreverPush() {
    if (!("Notification" in window) || !("serviceWorker" in navigator) || !("PushManager" in window)) return;
    if (Notification.permission === "denied") return;
    if (Notification.permission === "granted") {
        realizarInscricaoPush();
        return;
    }
    Notification.requestPermission().then(function (permission) {
        if (permission === "granted") realizarInscricaoPush();
    });
}

function realizarInscricaoPush() {
    navigator.serviceWorker.ready.then(function (reg) {
        reg.pushManager.getSubscription().then(function (sub) {
            if (sub) return sub;
            return reg.pushManager.subscribe({
                userVisibleOnly: true,
                applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY)
            });
        }).then(function (sub) {
            if (sub) salvarInscricaoPush(sub);
        });
    });
}

function salvarInscricaoPush(subscription) {
    SupaDB.getItem("push_subscriptions").then(function (lista) {
        lista = lista || [];
        var existe = lista.some(function (s) { return s.endpoint === subscription.endpoint; });
        if (existe) return;
        lista.push(JSON.parse(JSON.stringify(subscription)));
        SupaDB.setItem("push_subscriptions", lista);
    });
}

function desinscreverPush() {
    navigator.serviceWorker.ready.then(function (reg) {
        reg.pushManager.getSubscription().then(function (sub) {
            if (!sub) return;
            var endpoint = sub.endpoint;
            sub.unsubscribe().then(function () {
                SupaDB.getItem("push_subscriptions").then(function (lista) {
                    if (!lista) return;
                    lista = lista.filter(function (s) { return s.endpoint !== endpoint; });
                    SupaDB.setItem("push_subscriptions", lista);
                });
            });
        });
    });
}

function enviarPushAdmin() {
    if (!requireAdmin()) return;
    var titulo = document.getElementById("pushTitulo").value.trim();
    var corpo = document.getElementById("pushCorpo").value.trim();
    var url = document.getElementById("pushUrl").value.trim() || SITE_BASE_URL;
    var icon = document.getElementById("pushIcon").value.trim() || SITE_BASE_URL + "og-image.svg";
    if (!titulo) { showToastAviso("Digite um titulo para a notificacao"); return; }
    showLoading("Enviando notificacoes...");
    var payload = JSON.stringify({ title: titulo, body: corpo, url: url, icon: icon });
    SupaDB.getItem("push_vapid_private").then(function (privKey) {
        // Se tiver private key salva no Supabase, usa Edge Function
        var edgeUrl = SupaDB.getConfig().functionsUrl + "/send-push";
        var fnBody = {
            vapidPublic: VAPID_PUBLIC_KEY,
            vapidPrivate: privKey || "",
            payload: payload,
            contact: "mailto:contato@esportesaopedro.com.br"
        };
        return fetch(edgeUrl, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(fnBody)
        });
    }).then(function (res) {
        if (!res) return;
        if (res.ok) { showToastSave("Notificacao enviada para todos os inscritos!"); }
        else { return res.text().then(function (t) { throw new Error(t); }); }
    }).catch(function (err) {
        showToastAviso("Erro ao enviar: " + err.message + ". A Edge Function precisa ser implantada (veja supabase/functions/send-push/)");
        hideLoading();
    }).then(function () {
        hideLoading();
        document.getElementById("pushTitulo").value = "";
        document.getElementById("pushCorpo").value = "";
    });
}

function atualizarStatusPush() {
    SupaDB.getItem("push_subscriptions").then(function (lista) {
        var el = document.getElementById("pushStatus");
        if (!el) return;
        var total = (lista && Array.isArray(lista)) ? lista.length : 0;
        el.innerHTML = "Inscritos para receber notificacoes: <strong>" + total + "</strong> leitores" +
            (total > 0 && isAdmin() ? ' | <a href="#" onclick="testarPush()" style="color:var(--azul-medio);">Enviar teste</a>' : "") +
            ' | <a href="#" onclick="desinscreverPush();atualizarStatusPush();" style="color:var(--cinza-500);">Remover inscricoes expiradas</a>';
    });
}

function testarPush() {
    if (!requireAdmin()) return;
    var titulo = "Teste - Esporte Sao Pedro";
    var corpo = "Esta e uma notificacao de teste do admin";
    var url = SITE_BASE_URL;
    var icon = SITE_BASE_URL + "og-image.svg";
    showLoading("Enviando teste...");
    var payload = JSON.stringify({ title: titulo, body: corpo, url: url, icon: icon });
    SupaDB.getItem("push_vapid_private").then(function (privKey) {
        var edgeUrl = SupaDB.getConfig().functionsUrl + "/send-push";
        return fetch(edgeUrl, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ vapidPublic: VAPID_PUBLIC_KEY, vapidPrivate: privKey || "", payload: payload, contact: "mailto:contato@esportesaopedro.com.br" })
        });
    }).then(function (res) {
        if (!res) return;
        if (res.ok) { showToastSave("Teste enviado!"); } else { return res.text().then(function (t) { throw new Error(t); }); }
    }).catch(function (err) {
        showToastAviso("Edge Function nao implantada: " + err.message);
    }).then(function () { hideLoading(); });
}

// ===== FALA, TORCEDOR! =====

function enviarTorcedor() {
    var nome = document.getElementById("torcedorNome").value.trim();
    var texto = document.getElementById("torcedorTexto").value.trim();
    if (!nome || !texto) { showToastAviso("Preencha seu nome e o relato"); return; }
    var item = {
        id: Date.now().toString(36) + Math.random().toString(36).substr(2, 4),
        nome: nome,
        texto: texto,
        foto: document.getElementById("torcedorFoto").value.trim(),
        esporte: document.getElementById("torcedorEsporte").value,
        data: document.getElementById("torcedorData").value || new Date().toISOString().split("T")[0],
        enviadoEm: new Date().toISOString(),
        status: "pendente"
    };
    // Tenta salvar no Supabase (pode falhar se nao for admin - RLS)
    var supabaseOk = false;
    SupaDB.getItem("torcedor_submissoes").then(function (lista) {
        lista = lista || [];
        lista.push(item);
        return SupaDB.setItem("torcedor_submissoes", lista);
    }).then(function (ok) { supabaseOk = ok; }).catch(function () {});

    // Fallback: localStorage
    try {
        var local = JSON.parse(localStorage.getItem("esp_torcedor_submissoes") || "[]");
        local.push(item);
        localStorage.setItem("esp_torcedor_submissoes", JSON.stringify(local));
    } catch (e) {}

    var msg = document.getElementById("torcedorMsg");
    if (msg) {
        msg.style.display = "block";
        msg.innerHTML = "Obrigado, " + esc(nome) + "! Seu relato foi enviado para aprovacao.";
        msg.style.color = "#16a34a";
    }
    document.getElementById("torcedorNome").value = "";
    document.getElementById("torcedorTexto").value = "";
    document.getElementById("torcedorFoto").value = "";
    document.getElementById("torcedorEsporte").value = "";
    document.getElementById("torcedorData").value = "";
}

function renderTorcedorGaleria() {
    var el = document.getElementById("torcedorContent");
    if (!el) return;
    SupaDB.getItem("torcedor_conteudo").then(function (aprovados) {
        aprovados = aprovados || [];
        var locais = [];
        try { locais = JSON.parse(localStorage.getItem("esp_torcedor_conteudo") || "[]"); } catch (e) {}
        var todos = aprovados.concat(locais);
        if (todos.length === 0) {
            el.innerHTML = '<div class="empty-state"><div class="empty-state-icon">&#128172;</div><div class="empty-state-text">Nenhum relato da torcida ainda. Seja o primeiro a enviar!</div></div>';
            return;
        }
        el.innerHTML = '<div class="torcedor-grid">' +
            todos.sort(function (a, b) { return b.enviadoEm.localeCompare(a.enviadoEm); }).map(function (r) {
                return '<div class="torcedor-card">' +
                    (r.foto ? '<img src="' + esc(r.foto) + '" onerror="this.style.display=\'none\'">' : "") +
                    '<div class="torcedor-card-body">' +
                    '<p class="torcedor-card-texto">"' + esc(r.texto) + '"</p>' +
                    '<div class="torcedor-card-footer">' +
                    '<strong>' + esc(r.nome) + '</strong>' +
                    (r.esporte ? '<span>' + esc(r.esporte) + '</span>' : "") +
                    '<span>' + formatarDataCurtaStr(r.data || r.enviadoEm) + '</span>' +
                    '</div></div></div>';
            }).join("") +
            '</div>';
    });
}

function formatarDataCurtaStr(d) {
    if (!d) return "";
    var p = d.split("T")[0].split("-");
    if (p.length < 3) return d;
    return p[2] + "/" + p[1] + "/" + p[0];
}

function renderAdminTorcedor() {
    var el = document.getElementById("adminTorcedorList");
    if (!el) return;
    SupaDB.getItem("torcedor_submissoes").then(function (lista) {
        lista = lista || [];
        // Merge com localStorage
        try {
            var local = JSON.parse(localStorage.getItem("esp_torcedor_submissoes") || "[]");
            local.forEach(function (l) {
                if (!lista.some(function (x) { return x.id === l.id; })) lista.push(l);
            });
        } catch (e) {}
        var pendentes = lista.filter(function (r) { return r.status === "pendente"; });
        if (pendentes.length === 0) {
            el.innerHTML = '<p style="color:#94a3b8;font-size:0.85rem;">Nenhum relato pendente de moderacao.</p>';
            return;
        }
        el.innerHTML = pendentes.map(function (r) {
            return '<div style="padding:14px;background:var(--cinza-50);border-radius:8px;margin-bottom:10px;border:1px solid var(--cinza-100);">' +
                '<div style="display:flex;gap:12px;align-items:flex-start;">' +
                (r.foto ? '<img src="' + esc(r.foto) + '" style="width:60px;height:60px;object-fit:cover;border-radius:6px;flex-shrink:0;" onerror="this.style.display=\'none\'">' : "") +
                '<div style="flex:1;min-width:0;">' +
                '<strong>' + esc(r.nome) + '</strong>' +
                (r.esporte ? ' <span style="font-size:0.72rem;color:#64748b;">(' + esc(r.esporte) + ')</span>' : "") +
                '<p style="font-size:0.82rem;color:#475569;margin:4px 0;font-style:italic;">"' + esc(r.texto) + '"</p>' +
                '<span style="font-size:0.72rem;color:#94a3b8;">' + formatarDataCurtaStr(r.enviadoEm) + '</span>' +
                '</div>' +
                '<div style="display:flex;gap:6px;flex-shrink:0;">' +
                '<button class="btn btn-primary btn-sm" onclick="aprovarTorcedor(\'' + r.id + '\')" style="padding:4px 12px;font-size:0.75rem;">Aprovar</button>' +
                '<button class="btn btn-danger btn-sm" onclick="recusarTorcedor(\'' + r.id + '\')" style="padding:4px 12px;font-size:0.75rem;">Recusar</button>' +
                '</div></div></div>';
        }).join("");
    });
}

function aprovarTorcedor(id) {
    if (!requireAdmin()) return;
    SupaDB.getItem("torcedor_submissoes").then(function (lista) {
        lista = lista || [];
        var item = null;
        lista = lista.filter(function (r) {
            if (r.id === id) { item = r; return false; }
            return true;
        });
        if (!item) return;
        item.status = "aprovado";
        return SupaDB.setItem("torcedor_submissoes", lista).then(function () {
            return SupaDB.getItem("torcedor_conteudo");
        }).then(function (aprovados) {
            aprovados = aprovados || [];
            aprovados.push(item);
            return SupaDB.setItem("torcedor_conteudo", aprovados);
        }).then(function () {
            renderAdminTorcedor();
            renderTorcedorGaleria();
            showToastSave("Relato aprovado e publicado!");
        });
    });
}

function recusarTorcedor(id) {
    if (!requireAdmin()) return;
    SupaDB.getItem("torcedor_submissoes").then(function (lista) {
        lista = lista || [];
        lista = lista.filter(function (r) { return r.id !== id; });
        return SupaDB.setItem("torcedor_submissoes", lista);
    }).then(function () {
        renderAdminTorcedor();
        showToastSave("Relato recusado e removido.");
    });
}

// ===== REDES SOCIAIS (Linktree) =====

function renderRedesBadge(redes) {
    if (!redes) return "";
    var icons = [];
    if (redes.instagram) icons.push('<a href="' + esc(redes.instagram) + '" target="_blank" rel="noopener" class="rede-icon rede-insta" title="Instagram" onclick="event.stopPropagation()">Instagram</a>');
    if (redes.facebook) icons.push('<a href="' + esc(redes.facebook) + '" target="_blank" rel="noopener" class="rede-icon rede-face" title="Facebook" onclick="event.stopPropagation()">Facebook</a>');
    if (redes.youtube) icons.push('<a href="' + esc(redes.youtube) + '" target="_blank" rel="noopener" class="rede-icon rede-yt" title="YouTube" onclick="event.stopPropagation()">YouTube</a>');
    if (redes.whatsapp) icons.push('<a href="' + esc(redes.whatsapp) + '" target="_blank" rel="noopener" class="rede-icon rede-wpp" title="WhatsApp" onclick="event.stopPropagation()">WhatsApp</a>');
    if (redes.site) icons.push('<a href="' + esc(redes.site) + '" target="_blank" rel="noopener" class="rede-icon rede-site" title="Site" onclick="event.stopPropagation()">Site</a>');
    if (icons.length === 0) return "";
    return '<div class="redes-badge">' + icons.join("") + '</div>';
}

function abrirLinktree(id, tipo) {
    if (tipo === "time") { abrirPaginaTime(id); return; }
    var dados = getData("atletas");
    var item = dados.find(function (x) { return x.id === id; });
    if (!item) return;
    var hasRedes = item.redes && (item.redes.instagram || item.redes.facebook || item.redes.youtube || item.redes.whatsapp || item.redes.site);
    var html = '<div class="linktree-overlay" onclick="fecharLinktree()">' +
        '<div class="linktree-modal" onclick="event.stopPropagation()">' +
        '<button class="linktree-close" onclick="fecharLinktree()">&times;</button>' +
        (item.imagem ? '<img src="' + esc(item.imagem) + '" class="linktree-foto" onerror="this.style.display=\'none\'">' : "") +
        '<h2 class="linktree-nome">' + esc(item.nome) + '</h2>' +
        (item.posicao ? '<p class="linktree-sub">' + esc(item.posicao) + '</p>' : "") +
        (item.esporte ? '<p class="linktree-esporte">' + esc(item.esporte) + '</p>' : "") +
        (item.bio ? '<p class="linktree-bio">' + esc(item.bio) + '</p>' : "");
    if (hasRedes) {
        html += '<div class="linktree-links">';
        var r = item.redes;
        if (r.instagram) html += '<a href="' + esc(r.instagram) + '" target="_blank" rel="noopener" class="linktree-btn linktree-insta">&#128247; Instagram</a>';
        if (r.facebook) html += '<a href="' + esc(r.facebook) + '" target="_blank" rel="noopener" class="linktree-btn linktree-face">&#128250; Facebook</a>';
        if (r.youtube) html += '<a href="' + esc(r.youtube) + '" target="_blank" rel="noopener" class="linktree-btn linktree-yt">&#9654; YouTube</a>';
        if (r.whatsapp) html += '<a href="' + esc(r.whatsapp) + '" target="_blank" rel="noopener" class="linktree-btn linktree-wpp">&#128172; WhatsApp</a>';
        if (r.site) html += '<a href="' + esc(r.site) + '" target="_blank" rel="noopener" class="linktree-btn linktree-site">&#127760; Site</a>';
        html += '</div>';
    }
    html += '</div></div>';
    document.body.insertAdjacentHTML("beforeend", html);
}

function abrirPaginaTime(id) {
    var times = getData("times");
    var time = times.find(function (x) { return x.id === id; });
    if (!time) return;

    var esporte = ESPORTES.find(function (e) { return e.id === time.esporte; });
    var cor = esporte ? esporte.cor : "#1a3a6b";
    var icon = esporte ? esporte.icon : "&#9917;";
    var hasRedes = time.redes && (time.redes.instagram || time.redes.facebook || time.redes.youtube || time.redes.whatsapp || time.redes.site);

    var atletas = getData("atletas").filter(function (a) { return a.time === time.nome; });

    document.body.style.overflow = "hidden";

    var html = '<div class="pagina-time-overlay" onclick="fecharPaginaTime()">' +
        '<div class="pagina-time-wrapper" onclick="event.stopPropagation()">' +
            '<div class="pagina-time-hero" style="background:linear-gradient(135deg,' + cor + '15,' + cor + '05)">' +
                '<button class="pagina-time-voltar" onclick="fecharPaginaTime()">' +
                    '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"></polyline></svg>' +
                    ' Todos os Times' +
                '</button>' +
                '<div class="pagina-time-hero-inner">' +
                    (time.logo
                        ? '<img src="' + esc(time.logo) + '" alt="' + esc(time.nome) + '" class="pagina-time-logo">'
                        : '<div class="pagina-time-logo pagina-time-logo-placeholder" style="background:' + cor + '20;color:' + cor + '">' + icon + '</div>') +
                    '<div class="pagina-time-hero-texto">' +
                        '<h2 class="pagina-time-nome">' + esc(time.nome) + '</h2>' +
                        '<span class="pagina-time-badge" style="background:' + cor + '20;color:' + cor + '">' + icon + ' ' + (esporte ? esporte.nome : esc(time.esporte)) + '</span>' +
                    '</div>' +
                '</div>' +
            '</div>' +
            '<div class="pagina-time-corpo">' +
                (time.descricao ? '<div class="pagina-time-descricao">' + esc(time.descricao) + '</div>' : '');
    if (hasRedes) {
        html += '<div class="pagina-time-redes">';
        var r = time.redes;
        if (r.instagram) html += '<a href="' + esc(r.instagram) + '" target="_blank" rel="noopener" class="pagina-time-rede" style="background:#fce4ec;color:#c2185b">&#128247; Instagram</a>';
        if (r.facebook) html += '<a href="' + esc(r.facebook) + '" target="_blank" rel="noopener" class="pagina-time-rede" style="background:#e3f2fd;color:#1565c0">&#128250; Facebook</a>';
        if (r.youtube) html += '<a href="' + esc(r.youtube) + '" target="_blank" rel="noopener" class="pagina-time-rede" style="background:#ffebee;color:#c62828">&#9654; YouTube</a>';
        if (r.whatsapp) html += '<a href="' + esc(r.whatsapp) + '" target="_blank" rel="noopener" class="pagina-time-rede" style="background:#e8f5e9;color:#2e7d32">&#128172; WhatsApp</a>';
        if (r.site) html += '<a href="' + esc(r.site) + '" target="_blank" rel="noopener" class="pagina-time-rede" style="background:' + cor + '15;color:' + cor + '">&#127760; Site</a>';
        html += '</div>';
    }
    if (atletas.length > 0) {
        html += '<div class="pagina-time-atletas">' +
            '<h3 class="pagina-time-atletas-titulo">Atletas</h3>' +
            '<p class="pagina-time-atletas-sub">Jogadores vinculados a este time</p>' +
            '<div class="pagina-time-atletas-grid">';
        atletas.forEach(function (a) {
            html += '<div class="pagina-time-atleta-card" onclick="fecharPaginaTime();setTimeout(function(){abrirLinktree(\'' + a.id + '\',\'atleta\')},50)">' +
                (a.imagem
                    ? '<img src="' + esc(a.imagem) + '" alt="' + esc(a.nome) + '" class="pagina-time-atleta-foto">'
                    : '<div class="pagina-time-atleta-foto pagina-time-atleta-foto-placeholder">&#x1F3C3;</div>') +
                '<div class="pagina-time-atleta-info">' +
                    '<strong>' + esc(a.nome) + '</strong>' +
                    (a.posicao ? '<span>' + esc(a.posicao) + '</span>' : '') +
                '</div>' +
            '</div>';
        });
        html += '</div></div>';
    }
    html += '</div></div></div>';
    document.body.insertAdjacentHTML("beforeend", html);
}

function fecharPaginaTime() {
    var el = document.querySelector(".pagina-time-overlay");
    if (el) el.remove();
    document.body.style.overflow = "";
}

function fecharLinktree() {
    var el = document.querySelector(".linktree-overlay");
    if (el) el.remove();
}

// ===== MAPA ESPORTIVO =====
var _mapaMap = null;
var _mapaMarkers = [];
var _mapaCategoria = "todas";

function renderMapa() {
    var locais = getData("locais_esportivos") || [];
    var container = document.getElementById("mapaContainer");
    var lista = document.getElementById("mapaLista");
    if (!container) return;

    // Init map
    if (typeof L === "undefined") {
        container.innerHTML = '<div class="empty-state"><div class="empty-state-icon">&#128205;</div><div class="empty-state-text">Mapa nao disponivel (Leaflet nao carregou).</div></div>';
        return;
    }
    if (!_mapaMap) {
        container.innerHTML = '<div id="leafletMap" style="width:100%;height:400px;border-radius:12px;"></div>';
        _mapaMap = L.map("leafletMap", { zoomControl: true }).setView([-22.5483, -47.9140], 13);
        L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
            attribution: '&copy; <a href="https://openstreetmap.org/copyright">OpenStreetMap</a>',
            maxZoom: 18
        }).addTo(_mapaMap);
        setTimeout(function () { _mapaMap.invalidateSize(); }, 300);
    }
    _mapaMap.invalidateSize();

    // Clear old markers
    _mapaMarkers.forEach(function (m) { _mapaMap.removeLayer(m); });
    _mapaMarkers = [];

    // Filter
    var filtradas = _mapaCategoria === "todas" ? locais : locais.filter(function (l) { return l.categoria === _mapaCategoria; });

    // Add markers
    filtradas.forEach(function (l) {
        if (!l.lat || !l.lng) return;
        var cor = "#1a3f7a";
        switch (l.categoria) {
            case "estadio": cor = "#16a34a"; break;
            case "ginasio": cor = "#2563eb"; break;
            case "quadra": cor = "#d97706"; break;
            case "pista": cor = "#dc2626"; break;
            case "academia": cor = "#7c3aed"; break;
            case "parque": cor = "#059669"; break;
        }
        var icone = L.divIcon({
            className: "mapa-marcador",
            html: '<div style="background:' + cor + ';width:16px;height:16px;border-radius:50%;border:3px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,0.3);"></div>',
            iconSize: [16, 16],
            iconAnchor: [8, 8]
        });
        var popupHtml = '<div style="min-width:180px;">' +
            (l.foto ? '<img src="' + esc(l.foto) + '" style="width:100%;height:100px;object-fit:cover;border-radius:6px;margin-bottom:8px;" onerror="this.style.display=\'none\'">' : "") +
            '<strong style="font-size:0.95rem;">' + esc(l.nome) + '</strong>' +
            (l.categoria ? '<br><span style="font-size:0.75rem;color:#64748b;text-transform:uppercase;">' + esc(l.categoria) + '</span>' : "") +
            (l.endereco ? '<br><span style="font-size:0.8rem;color:#475569;">' + esc(l.endereco) + '</span>' : "") +
            (l.descricao ? '<br><span style="font-size:0.78rem;color:#64748b;">' + esc(l.descricao) + '</span>' : "") +
            (l.instagram ? '<br><a href="' + esc(l.instagram) + '" target="_blank" style="font-size:0.78rem;color:var(--azul-medio);">Instagram</a>' : "") +
            (l.site ? ' | <a href="' + esc(l.site) + '" target="_blank" style="font-size:0.78rem;color:var(--azul-medio);">Site</a>' : "") +
            '</div>';
        var marker = L.marker([l.lat, l.lng], { icon: icone }).addTo(_mapaMap);
        marker.bindPopup(popupHtml);
        _mapaMarkers.push(marker);
    });

    // Fit bounds
    if (_mapaMarkers.length > 0) {
        var group = L.featureGroup(_mapaMarkers);
        _mapaMap.fitBounds(group.getBounds().pad(0.15));
    }

    // Render list
    if (lista) {
        if (filtradas.length === 0) {
            lista.innerHTML = '<div class="empty-state"><div class="empty-state-icon">&#128205;</div><div class="empty-state-text">Nenhum local cadastrado nesta categoria.</div></div>';
        } else {
            lista.innerHTML = '<h3 style="margin-top:20px;font-size:1rem;">Locais encontrados: ' + filtradas.length + '</h3>' +
                '<div class="mapa-card-grid">' +
                filtradas.map(function (l) {
                    return '<div class="mapa-card">' +
                        (l.foto ? '<img src="' + esc(l.foto) + '" onerror="this.style.display=\'none\'">' : "") +
                        '<div class="mapa-card-info">' +
                        '<strong>' + esc(l.nome) + '</strong>' +
                        '<span class="mapa-card-cat">' + esc(l.categoria) + '</span>' +
                        (l.endereco ? '<span>' + esc(l.endereco) + '</span>' : "") +
                        '</div></div>';
                }).join("") +
                '</div>';
        }
    }
}

function filtrarMapa(cat, btn) {
    _mapaCategoria = cat;
    document.querySelectorAll("#mapaFiltros .chip").forEach(function (c) { c.classList.remove("active"); });
    if (btn) btn.classList.add("active");
    renderMapa();
}

function salvarLocal() {
    if (!requireAdmin()) return;
    var locais = getData("locais_esportivos") || [];
    var id = Date.now().toString(36) + Math.random().toString(36).substr(2, 4);
    var item = {
        id: id,
        nome: document.getElementById("localNome").value.trim(),
        categoria: document.getElementById("localCategoria").value,
        endereco: document.getElementById("localEndereco").value.trim(),
        lat: parseFloat(document.getElementById("localLat").value) || null,
        lng: parseFloat(document.getElementById("localLng").value) || null,
        foto: document.getElementById("localFoto").value.trim(),
        descricao: document.getElementById("localDescricao").value.trim(),
        instagram: document.getElementById("localInsta").value.trim(),
        site: document.getElementById("localSite").value.trim()
    };
    if (!item.nome) { showToastAviso("Digite o nome do local"); return; }
    if (!item.lat || !item.lng) { showToastAviso("Informe latitude e longitude"); return; }
    locais.push(item);
    setData("locais_esportivos", locais);
    renderAdminLocaisList();
    renderMapa();
    showToastSave("Local adicionado!");
    document.getElementById("adminLocal").style.display = "none";
    ["localNome","localEndereco","localLat","localLng","localFoto","localDescricao","localInsta","localSite"].forEach(function (id) {
        document.getElementById(id).value = "";
    });
}

function removerLocal(id) {
    if (!requireAdmin()) return;
    var locais = getData("locais_esportivos") || [];
    locais = locais.filter(function (l) { return l.id !== id; });
    setData("locais_esportivos", locais);
    renderAdminLocaisList();
    renderMapa();
    showToastSave("Local removido!");
}

function renderAdminLocaisList() {
    var el = document.getElementById("adminLocaisList");
    if (!el) return;
    var locais = getData("locais_esportivos") || [];
    if (locais.length === 0) {
        el.innerHTML = '<p style="color:#94a3b8;font-size:0.85rem;">Nenhum local cadastrado.</p>';
        return;
    }
    el.innerHTML = '<h4 style="font-size:0.95rem;margin-bottom:8px;">Locais cadastrados (' + locais.length + ')</h4>' +
        locais.map(function (l) {
            return '<div style="display:flex;align-items:center;gap:10px;padding:10px;background:var(--cinza-50);border-radius:6px;margin-bottom:6px;border:1px solid var(--cinza-100);">' +
                '<div style="flex:1;min-width:0;">' +
                '<strong style="font-size:0.85rem;">' + esc(l.nome) + '</strong>' +
                '<span style="font-size:0.72rem;color:#64748b;margin-left:8px;">' + esc(l.categoria) + '</span>' +
                (l.endereco ? '<br><span style="font-size:0.75rem;color:#94a3b8;">' + esc(l.endereco) + '</span>' : "") +
                '</div>' +
                '<button class="btn btn-danger btn-sm" onclick="removerLocal(\'' + l.id + '\')" style="padding:4px 10px;font-size:0.75rem;">Remover</button>' +
                '</div>';
        }).join("");
}

// ===== BANNER DO SITE =====

function salvarBanner() {
    if (!requireAdmin()) return;
    var config = {
        tipo: document.getElementById("bannerTipo").value,
        titulo: document.getElementById("bannerTitulo").value.trim(),
        url: document.getElementById("bannerUrl").value.trim(),
        conteudo: document.getElementById("bannerConteudo").value.trim(),
        link: document.getElementById("bannerLink").value.trim(),
        corFundo: document.getElementById("bannerCorFundo").value,
        ativo: document.getElementById("bannerAtivo").checked,
        dataInicio: document.getElementById("bannerDataInicio").value,
        dataFim: document.getElementById("bannerDataFim").value
    };
    SupaDB.setItem("banner", config);
    renderBannerPreview(config);
    carregarBanner();
    showToastSave("Banner salvo!");
}

function removerBanner() {
    if (!requireAdmin()) return;
    SupaDB.removeItem("banner");
    document.getElementById("bannerPreview").innerHTML = "";
    document.getElementById("siteBanner").classList.add("oculto");
    showToastSave("Banner removido!");
}

function renderBannerPreview(config) {
    var el = document.getElementById("bannerPreview");
    if (!el) return;
    if (!config || !config.tipo) {
        el.innerHTML = '<div class="site-banner-preview">Configure o banner acima</div>';
        return;
    }
    var html = "<h4 style=\"margin-bottom:8px;font-size:0.85rem;color:var(--cinza-600);\">Preview:</h4>";
    switch (config.tipo) {
        case "imagem":
            html += '<div style="background:' + config.corFundo + ';padding:12px;border-radius:8px;text-align:center;">' +
                (config.link ? '<a href="' + esc(config.link) + '" target="_blank">' : "") +
                '<img src="' + esc(config.url) + '" style="max-width:100%;max-height:200px;border-radius:6px;display:block;margin:0 auto;" onerror="this.style.display=\'none\'">' +
                (config.link ? '</a>' : "") +
                '</div>';
            break;
        case "comercial":
            html += '<div style="background:' + config.corFundo + ';padding:20px;border-radius:8px;text-align:center;color:#fff;">' +
                (config.titulo ? '<div style="font-size:1.1rem;font-weight:700;margin-bottom:4px;">' + esc(config.titulo) + '</div>' : "") +
                (config.conteudo ? '<div style="font-size:0.85rem;opacity:0.9;">' + esc(config.conteudo) + '</div>' : "") +
                (config.link ? '<div style="margin-top:8px;"><span style="display:inline-block;padding:6px 18px;background:var(--dourado);color:var(--azul-escuro);border-radius:6px;font-weight:700;font-size:0.8rem;">Saiba mais</span></div>' : "") +
                '</div>';
            break;
        case "noticia":
            html += '<div style="background:' + config.corFundo + ';padding:16px;border-radius:8px;display:flex;align-items:center;gap:16px;color:#fff;">' +
                (config.url ? '<img src="' + esc(config.url) + '" style="width:80px;height:60px;object-fit:cover;border-radius:6px;flex-shrink:0;" onerror="this.style.display=\'none\'">' : "") +
                '<div style="flex:1;">' +
                (config.titulo ? '<strong style="display:block;font-size:0.9rem;">' + esc(config.titulo) + '</strong>' : "") +
                (config.conteudo ? '<span style="font-size:0.78rem;opacity:0.75;">' + esc(config.conteudo) + '</span>' : "") +
                '</div>' +
                (config.link ? '<a href="' + esc(config.link) + '" style="white-space:nowrap;padding:6px 16px;background:var(--dourado);color:var(--azul-escuro);border-radius:6px;font-weight:700;font-size:0.78rem;text-decoration:none;">Leia mais</a>' : "") +
                '</div>';
            break;
        case "video":
            var videoEmbed = gerarEmbedBannerVideo(config.url);
            html += '<div style="background:' + config.corFundo + ';padding:12px;border-radius:8px;text-align:center;">' +
                (config.titulo ? '<div style="font-size:0.95rem;font-weight:700;color:#fff;margin-bottom:8px;">' + esc(config.titulo) + '</div>' : "") +
                (videoEmbed || '<div style="color:var(--cinza-400);font-size:0.8rem;padding:20px;">URL de video invalida</div>') +
                '</div>';
            break;
    }
    el.innerHTML = html;
}

function gerarEmbedBannerVideo(url) {
    if (!url) return null;
    var ytMatch = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([a-zA-Z0-9_-]{11})/);
    if (ytMatch) {
        return '<div class="video-embed"><iframe src="https://www.youtube.com/embed/' + ytMatch[1] + '" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen loading="lazy"></iframe></div>';
    }
    var twitchMatch = url.match(/(?:twitch\.tv\/)([a-zA-Z0-9_]+)/i);
    if (twitchMatch) {
        return '<div class="video-embed"><iframe src="https://player.twitch.tv/?channel=' + twitchMatch[1] + '&parent=' + location.hostname + '" allowfullscreen loading="lazy"></iframe></div>';
    }
    if (/(facebook\.com|fb\.watch)\//i.test(url)) {
        return '<div class="video-embed"><iframe src="https://www.facebook.com/plugins/video.php?href=' + encodeURIComponent(url) + '&show_text=0" allowfullscreen loading="lazy"></iframe></div>';
    }
    var instaMatch = url.match(/instagram\.com\/(?:p|reel)\/([a-zA-Z0-9_-]+)/i);
    if (instaMatch) {
        return '<div class="video-embed"><iframe src="https://www.instagram.com/p/' + instaMatch[1] + '/embed/" allowfullscreen loading="lazy"></iframe></div>';
    }
    return null;
}

function carregarBanner() {
    SupaDB.getItem("banner").then(function (config) {
        // Popula admin form se admin
        if (isAdmin()) {
            var bannerMap = {
                bannerTipo: "tipo", bannerTitulo: "titulo", bannerUrl: "url",
                bannerConteudo: "conteudo", bannerLink: "link", bannerCorFundo: "corFundo",
                bannerDataInicio: "dataInicio", bannerDataFim: "dataFim"
            };
            Object.keys(bannerMap).forEach(function (id) {
                var el = document.getElementById(id);
                if (!el) return;
                var key = bannerMap[id];
                if (el.type === "color") { el.value = (config && config[key]) || "#0a1628"; return; }
                el.value = (config && config[key]) || "";
            });
            var ativoEl = document.getElementById("bannerAtivo");
            if (ativoEl) ativoEl.checked = config ? config.ativo : false;
            renderBannerPreview(config || null);
        }
        var el = document.getElementById("siteBanner");
        var content = document.getElementById("siteBannerContent");
        if (!el || !content) return;
        if (!config || !config.tipo || !config.ativo) {
            el.classList.add("oculto");
            return;
        }
        var hoje = new Date().toISOString().split("T")[0];
        if (config.dataInicio && config.dataInicio > hoje) { el.classList.add("oculto"); return; }
        if (config.dataFim && config.dataFim < hoje) { el.classList.add("oculto"); return; }
        if (localStorage.getItem("bannerFechado") === "1") { el.classList.add("oculto"); return; }

        el.style.background = config.corFundo || "#0a1628";
        var html = "";

        switch (config.tipo) {
            case "imagem":
                html = '<div class="site-banner-tipo-imagem">' +
                    (config.link ? '<a href="' + esc(config.link) + '" target="_blank" rel="noopener">' : "") +
                    '<img src="' + esc(config.url) + '" alt="' + esc(config.titulo || "Banner") + '" onerror="this.parentNode.removeChild(this)">' +
                    (config.link ? '</a>' : "") +
                    '</div>';
                break;
            case "comercial":
                html = '<div class="site-banner-tipo-comercial">' +
                    (config.titulo ? '<div class="banner-titulo">' + esc(config.titulo) + '</div>' : "") +
                    (config.conteudo ? '<div class="banner-texto">' + esc(config.conteudo) + '</div>' : "") +
                    (config.link ? '<a href="' + esc(config.link) + '" target="_blank" rel="noopener">Saiba mais</a>' : "") +
                    '</div>';
                break;
            case "noticia":
                html = '<div class="site-banner-tipo-noticia">' +
                    (config.url ? '<img src="' + esc(config.url) + '" alt="' + esc(config.titulo || "") + '" onerror="this.style.display=\'none\'">' : "") +
                    '<div class="banner-noticia-info">' +
                    (config.titulo ? '<strong>' + esc(config.titulo) + '</strong>' : "") +
                    (config.conteudo ? '<span>' + esc(config.conteudo) + '</span>' : "") +
                    '</div>' +
                    (config.link ? '<a href="' + esc(config.link) + '" target="_blank" rel="noopener">Leia mais</a>' : "") +
                    '</div>';
                break;
            case "video":
                var videoEmbed = gerarEmbedBannerVideo(config.url);
                html = '<div class="site-banner-tipo-video">' +
                    (config.titulo ? '<div class="banner-titulo">' + esc(config.titulo) + '</div>' : "") +
                    (videoEmbed || '<p style="opacity:0.7;font-size:0.85rem;">Video nao disponivel</p>') +
                    '</div>';
                break;
        }
        content.innerHTML = html;
        el.classList.remove("oculto");
    });
}

function fecharBanner() {
    document.getElementById("siteBanner").classList.add("oculto");
    localStorage.setItem("bannerFechado", "1");
}

document.addEventListener("DOMContentLoaded", function () {
    limparDadosDemo();
    carregarTema();

    checkAdminSession().then(function () {
        return SupaDB.loadAll();
    }).then(function () {
        atualizarData();
        renderTicker();
        //renderSportsGrid(); // seção removida — sem dados de resultados ainda
        renderInicio();
        renderHeroStats();
        initScrollTop();
        atualizarLiveNav();
        atualizarLiveStatus();
        carregarSiteLogo();
        carregarBanner();
        inscreverPush();
        renderSobreEditavel();
        renderPatrocinadoresPublico();

        var loadEl = document.getElementById("supaLoading");
        if (loadEl) loadEl.style.display = "none";
    });

    // Timer: verifica programacao a cada 15s para auto-play no horario
    setInterval(function () {
        var secao = document.querySelector(".secao-page.active");
        if (secao && secao.id === "secao-inicio") {
            renderProgramacaoHome();
        }
    }, 15000);

    document.addEventListener("keydown", function (e) {
        if (e.key === "Escape") {
            var liveModal = document.getElementById("liveModal");
            if (liveModal && liveModal.classList.contains("active")) {
                fecharLiveModal();
            }
            var noticiaModal = document.getElementById("noticiaModal");
            if (noticiaModal && noticiaModal.classList.contains("active")) {
                fecharNoticiaModal();
            }
            var adminModal = document.getElementById("adminModal");
            if (adminModal && adminModal.classList.contains("active")) {
                fecharModalAdmin();
            }
            var editNoticia = document.getElementById("editarNoticiaModal");
            if (editNoticia && editNoticia.classList.contains("active")) {
                fecharEditarNoticia();
            }
        }
    });
});

function atualizarData() {
    var hoje = new Date();
    var dias = ["Domingo", "Segunda-feira", "Terca-feira", "Quarta-feira", "Quinta-feira", "Sexta-feira", "Sabado"];
    var meses = ["Janeiro", "Fevereiro", "Marco", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];
    var el = document.getElementById("headerDate");
    if (el) el.textContent = dias[hoje.getDay()] + ", " + hoje.getDate() + " de " + meses[hoje.getMonth()] + " de " + hoje.getFullYear();
}

// ===== NAVEGACAO =====
function navegar(secao, e) {
    if (e) e.preventDefault();

    document.querySelectorAll(".secao-page").forEach(function (s) { s.classList.remove("active"); });
    var el = document.getElementById("secao-" + secao);
    if (el) el.classList.add("active");

    document.querySelectorAll(".nav-link").forEach(function (l) { l.classList.remove("active"); });
    document.querySelectorAll(".nav-link").forEach(function (l) {
        var onclick = l.getAttribute("onclick") || "";
        if (onclick.indexOf("'" + secao + "'") !== -1) l.classList.add("active");
    });

    // Fechar menu mobile
    document.getElementById("mainNav").classList.remove("open");

    // Render da secao
    switch (secao) {
        case "inicio": renderInicio(); break;
        case "noticias": renderNoticias(); break;
        case "campeonatos": renderCampeonatos("futebol"); break;
        case "calendario": renderCalendario(); break;
        case "atletas": renderAtletas(); break;
        case "galeria": renderGaleria(); if (isAdmin()) renderAdminAlbuns(); break;
        case "videos": renderVideos(); break;
        case "podcast": renderEpisodios(); break;
        case "opiniao": renderOpinioes(); break;
        case "conquistas": renderConquistas(); break;
        case "torcedor": renderTorcedorGaleria(); break;
        case "mapa": renderMapa(); renderAdminLocaisList(); break;
        case "redacao":     if (!isAdmin()) { navegar("inicio", null); return; } renderTemplatesPauta(); renderAdminPautas(); renderEditorialDashboard(); renderAdminNewsList(); renderCalendarioEditorial(); break;
        case "tv-esporte": window.location.href = "tv/"; return;
        case "radio": renderRadio(); break;
        case "sobre": atualizarStorageInfo(); renderDashboardUsoPortal(); renderSobreEditavel(); atualizarLiveStatus(); renderAdminPatrocinadores(); renderAdminEnquetes(); renderAdminResumos(); renderAdminClassificacao(); renderAdminJogos(); renderAdminTimes(); renderNewsletterAdmin(); renderMonitorPautas(); renderConfigIA(); carregarBanner(); atualizarStatusPush(); renderAdminTorcedor(); renderAdminFinanceiro(); renderCalculadoraFinanceira(); renderOrcamentos(); renderAdminProgramacao(); break;
    }

    window.scrollTo({ top: 0, behavior: "smooth" });
}

function toggleMobileMenu() {
    document.getElementById("mainNav").classList.toggle("open");
}

// ===== TICKER =====
function renderTicker() {
    var noticias = getData("noticias").slice(0, 5);
    var jogos = getData("jogos").slice(0, 3);
    var textos = [];

    noticias.forEach(function (n) { textos.push("\u26A1 " + n.titulo); });
    jogos.forEach(function (j) {
        var txt = "\uD83D\uDCC5 " + j.timeCasa;
        if (j.timeFora) txt += " x " + j.timeFora;
        txt += " - " + formatarData(j.data) + " " + (j.hora || "");
        textos.push(txt);
    });

    var el = document.getElementById("tickerText");
    if (el) el.textContent = textos.join("     \u2022     ");
}

// ===== HERO STATS =====
function renderHeroStats() {
    var campeonatos = getCampeonatos();
    var jogos = getData("jogos");
    var totalTimes = 0;
    var totalResultados = 0;
    var totalGols = 0;

    campeonatos.forEach(function (c) {
        totalTimes += (c.times || []).length;
        (c.resultados || []).forEach(function (r) {
            totalResultados++;
            totalGols += (parseInt(r.placarCasa) || 0) + (parseInt(r.placarFora) || 0);
        });
    });

    animateCounter("statTimes", totalTimes);
    animateCounter("statJogos", jogos.length + totalResultados);
    animateCounter("statGols", totalGols);
}

function animateCounter(id, target) {
    var el = document.getElementById(id);
    if (!el) return;
    var start = 0;
    var duration = 1500;
    var startTime = null;

    function step(timestamp) {
        if (!startTime) startTime = timestamp;
        var progress = Math.min((timestamp - startTime) / duration, 1);
        var current = Math.floor(progress * target);
        el.textContent = current;
        if (progress < 1) requestAnimationFrame(step);
        else el.textContent = target;
    }

    requestAnimationFrame(step);
}

// ===== SPORTS GRID =====
function renderSportsGrid() {
    var grid = document.getElementById("sportsGrid");
    if (!grid) return;
    grid.innerHTML = "";

    ESPORTES.forEach(function (esporte) {
        var count = getData("resultados").filter(function (r) { return r.esporte === esporte.id; }).length;
        var div = document.createElement("div");
        div.className = "sport-card";
        div.onclick = function () {
            if (["futebol", "volei", "basquete"].indexOf(esporte.id) !== -1) {
                navegar("campeonatos", null);
                setTimeout(function () { selectCampTab(esporte.id, null); }, 100);
            } else {
                navegar("noticias", null);
                setTimeout(function () { filtrarNoticias(esporte.id, null); }, 100);
            }
        };
        div.innerHTML =
            '<span class="sport-card-icon">' + esporte.icon + '</span>' +
            '<div class="sport-card-name">' + esc(esporte.nome) + '</div>' +
            '<div class="sport-card-count">' + count + ' resultado' + (count !== 1 ? 's' : '') + '</div>';
        grid.appendChild(div);
    });
}

// ===== PAGINA INICIO =====
function renderInicio() {
    renderNoticiasHome();
    renderPlacarAoVivo();
    renderProximosJogos();
    renderClassificacaoHome();
    renderArtilheirosHome();
    renderEnqueteHome();
    renderResumoSemana();
    renderFinanceiroHome();
    renderProgramacaoHome();
}

function renderFinanceiroHome() {
    if (!isAdmin()) return;
    var container = document.getElementById("finAdminHome");
    if (!container) return;
    var orcamentos = getOrcamentos();
    var produtos = getProdutosFinanceiros();
    var totalVendidos = orcamentos.filter(function (o) { return o.status === "vendido"; }).length;
    var somaVendidos = orcamentos.filter(function (o) { return o.status === "vendido"; }).reduce(function (acc, o) { return acc + (parseFloat(o.total) || 0); }, 0);
    var orcamentosAbertos = orcamentos.filter(function (o) { return o.status === "orcamento"; }).length;
    container.innerHTML =
        '<div class="card-panel" style="border-top:4px solid var(--dourado);">' +
            '<div class="card-panel-header">' +
                '<h3 style="font-size:1rem;">Dashboard Financeiro</h3>' +
                '<span class="badge">ADMIN</span>' +
            '</div>' +
            '<div class="fin-orc-resumo">' +
                '<div class="fin-orc-resumo-item">' +
                    '<span class="fin-orc-resumo-label">Produtos</span>' +
                    '<span class="fin-orc-resumo-valor">' + produtos.length + '</span>' +
                '</div>' +
                '<div class="fin-orc-resumo-item">' +
                    '<span class="fin-orc-resumo-label">Orcamentos Abertos</span>' +
                    '<span class="fin-orc-resumo-valor">' + orcamentosAbertos + '</span>' +
                '</div>' +
                '<div class="fin-orc-resumo-item">' +
                    '<span class="fin-orc-resumo-label">Vendidos</span>' +
                    '<span class="fin-orc-resumo-valor verde">' + totalVendidos + '</span>' +
                '</div>' +
                '<div class="fin-orc-resumo-item">' +
                    '<span class="fin-orc-resumo-label">Faturamento</span>' +
                    '<span class="fin-orc-resumo-valor verde">R$ ' + (somaVendidos.toFixed(2).replace(".", ",")) + '</span>' +
                '</div>' +
            '</div>' +
        '</div>';
}

function renderNoticiasHome() {
    var noticias = getData("noticias").filter(function (n) {
        var st = n.status || (n.rascunho ? "rascunho" : "publicada");
        return st !== "rascunho" && st !== "revisao";
    }).sort(function (a, b) {
        if (a.destaque && !b.destaque) return -1;
        if (!a.destaque && b.destaque) return 1;
        return b.data.localeCompare(a.data);
    }).slice(0, 3);
    var grid = document.getElementById("newsGrid");
    if (!grid) return;
    grid.innerHTML = "";

    if (noticias.length === 0) {
        grid.innerHTML = '<div class="empty-state"><div class="empty-state-icon">\uD83D\uDCF0</div><div class="empty-state-text">Nenhuma noticia publicada ainda.</div></div>';
        return;
    }

    noticias.forEach(function (n) {
        grid.innerHTML += renderNewsCard(n);
    });
    injetarNewsArticleJSONLD(noticias);
}

function renderNewsCard(n) {
    var esporte = ESPORTES.find(function (e) { return e.id === n.categoria; });
    var icon = esporte ? esporte.icon : "\uD83D\uDCF0";
    var midiaHtml = renderMidia(n.imagem, n.video, n.titulo);
    if (!midiaHtml) midiaHtml = '<div class="news-card-img">' + icon + '</div>';

    var temFonteUrl = n.fonte && /^https?:\/\//i.test(n.fonte.trim());
    var fonteHtml = temFonteUrl
        ? '<div class="news-card-fonte"><a href="' + esc(n.fonte) + '" target="_blank" rel="noopener" onclick="event.stopPropagation();">Ver fonte original &rarr;</a></div>'
        : '';

    var rascunhoLabel = n.rascunho || n.status === "rascunho" ? ' <span class="news-card-rascunho">RASCUNHO</span>' : '';
    var statusLabel = n.status && n.status !== "publicada" && !n.rascunho ? ' <span class="news-card-status ' + esc(n.status) + '">' + esc(n.status.toUpperCase()) + '</span>' : '';
    var destaqueLabel = n.destaque ? ' <span class="news-card-destaque">&#9733; DESTAQUE</span>' : '';
    var destaqueBtnText = n.destaque ? 'Remover Destaque' : 'Destacar';
    var cidadeNome = nomeCidade(n.cidade);
    var cidadeHtml = (n.cidade && n.cidade !== 'sao-pedro')
        ? ' <span class="news-card-cidade">' + esc(cidadeNome) + '</span>'
        : '';

    var adminHtml = isAdmin()
        ? '<div class="news-card-actions admin-only">' +
                '<button onclick="event.stopPropagation();editarNoticia(\'' + n.id + '\')">Editar</button>' +
                '<button onclick="event.stopPropagation();toggleDestaque(\'' + n.id + '\')">' + destaqueBtnText + '</button>' +
                '<button onclick="event.stopPropagation();deletarNoticia(\'' + n.id + '\')">Excluir</button>' +
            '</div>'
        : '';

    return '<div class="news-card' + (n.destaque ? ' news-card-featured' : '') + '" onclick="abrirNoticia(\'' + n.id + '\')">' +
        midiaHtml +
        '<div class="news-card-body">' +
            '<span class="news-card-cat ' + esc(n.categoria) + '">' + esc(n.categoria) + '</span>' + cidadeHtml + destaqueLabel + rascunhoLabel +
            '<h3 class="news-card-title">' + esc(n.titulo) + '</h3>' +
            '<p class="news-card-excerpt">' + esc(stripHtml(n.corpo)) + '</p>' +
            '<div class="news-card-date">' + formatarData(n.data) +
                (n.autor ? ' &middot; Por ' + esc(n.autor) : '') +
                (isAdmin() ? ' &middot; ' + getViews(n.id) + ' views' : '') +
            '</div>' +
            fonteHtml +
            adminHtml +
        '</div></div>';
}

function abrirNoticia(id) {
    var noticias = getData("noticias");
    var n = noticias.find(function (x) { return x.id === id; });
    if (!n) return;

    var esporte = ESPORTES.find(function (e) { return e.id === n.categoria; });
    var catClass = esc(n.categoria);

    var midiaHtml = '';
    if (n.video) {
        var ytId = extrairYoutubeId(n.video);
        if (ytId) {
            midiaHtml = '<div class="news-modal-video"><iframe src="https://www.youtube.com/embed/' + ytId + '" frameborder="0" allowfullscreen></iframe></div>';
        } else {
            midiaHtml = '<div class="news-modal-video"><video src="' + esc(n.video) + '" controls></video></div>';
        }
    } else if (n.imagem) {
        midiaHtml = '<img class="news-modal-img" src="' + esc(n.imagem) + '" alt="' + esc(n.titulo) + '">';
    }

    var galeriaHtml = '';
    if (n.galeria && n.galeria.length > 0) {
        galeriaHtml = '<div class="news-modal-galeria">';
        n.galeria.forEach(function (url) {
            galeriaHtml += '<img src="' + esc(url) + '" alt="Foto" class="news-modal-galeria-img" loading="lazy" onclick="event.stopPropagation();abrirLightboxUrl(\'' + esc(url) + '\')">';
        });
        galeriaHtml += '</div>';
    }

    var temFonteUrl = n.fonte && /^https?:\/\//i.test(n.fonte.trim());
    var fonteHtml = temFonteUrl
        ? '<div class="news-modal-fonte"><a href="' + esc(n.fonte) + '" target="_blank" rel="noopener">Ver fonte original &rarr;</a></div>'
        : '';

    var resumo = stripHtml(n.corpo).substring(0, 150);
    var shareText = encodeURIComponent(n.titulo + "\n\n" + resumo + "...\n\nLeia mais no Esporte Sao Pedro:");
    var shareUrl = encodeURIComponent(window.location.origin + window.location.pathname);

    var shareHtml = '<div class="news-modal-share">' +
        '<span class="share-label">Compartilhar:</span>' +
        '<a href="https://wa.me/?text=' + shareText + '%20' + shareUrl + '" target="_blank" rel="noopener" class="share-btn share-whatsapp" title="WhatsApp">WhatsApp</a>' +
        '<a href="https://www.facebook.com/sharer/sharer.php?u=' + shareUrl + '&quote=' + encodeURIComponent(n.titulo) + '" target="_blank" rel="noopener" class="share-btn share-facebook" title="Facebook">Facebook</a>' +
        '<button class="share-btn share-copy" onclick="copiarLinkNoticia(\'' + esc(n.titulo) + '\')" title="Copiar texto">Copiar</button>' +
        '</div>';

    var autorHtml = n.autor ? '<div class="news-modal-autor">Por ' + esc(n.autor) + '</div>' : '';
    var tagsHtml = '';
    if (n.tags && n.tags.length > 0) {
        tagsHtml = '<div class="news-modal-tags">';
        n.tags.forEach(function (t) {
            tagsHtml += '<span class="news-tag" onclick="filtrarPorTag(\'' + esc(t) + '\')">' + esc(t) + '</span>';
        });
        tagsHtml += '</div>';
    }

    var relatedHtml = '';
    var related = noticias.filter(function (x) {
        return x.id !== n.id && !x.rascunho && x.status !== "rascunho" && x.status !== "revisao";
    }).filter(function (x) {
        if (x.categoria === n.categoria) return true;
        if (n.tags && x.tags) {
            return n.tags.some(function (t) { return x.tags.indexOf(t) !== -1; });
        }
        return false;
    }).slice(0, 3);
    if (related.length > 0) {
        relatedHtml = '<div class="news-modal-related"><h4>Noticias Relacionadas</h4><div class="related-grid">';
        related.forEach(function (r) {
            relatedHtml += '<div class="related-card" onclick="abrirNoticia(\'' + r.id + '\')">' +
                (r.imagem ? '<img src="' + esc(r.imagem) + '" alt="">' : '') +
                '<div class="related-info"><span class="related-cat">' + esc(r.categoria) + '</span>' +
                '<strong>' + esc(r.titulo) + '</strong></div></div>';
        });
        relatedHtml += '</div></div>';
    }

    var content = document.getElementById("noticiaModalContent");
    content.innerHTML =
        midiaHtml +
        '<span class="news-modal-cat news-card-cat ' + catClass + '">' + esc(n.categoria) + '</span>' +
        '<h2 class="news-modal-title">' + esc(n.titulo) + '</h2>' +
        '<div class="news-modal-date">' + formatarData(n.data) + '</div>' +
        autorHtml +
        '<div class="news-modal-text">' + sanitizeHtml(n.corpo) + '</div>' +
        tagsHtml +
        galeriaHtml +
        fonteHtml +
        relatedHtml +
        shareHtml;

    document.getElementById("noticiaModal").classList.add("active");

    // Contar visualizacao - limpa cache para buscar dados frescos do Supabase
    delete SupaDB.getCache()["views"];
    SupaDB.getItem("views").then(function (freshViews) {
        if (!freshViews || Array.isArray(freshViews) || typeof freshViews !== "object") freshViews = {};
        freshViews[id] = (freshViews[id] || 0) + 1;
        setData("views", freshViews);
    });
}

function getViews(id) {
    var views = getData("views");
    if (!views || Array.isArray(views) || typeof views !== "object") views = {};
    return views[id] || 0;
}

function copiarLinkNoticia(titulo) {
    var texto = titulo + "\n\nLeia mais: " + window.location.href;
    if (navigator.clipboard) {
        navigator.clipboard.writeText(texto).then(function () { showToastSave("Link copiado!"); });
    } else {
        prompt("Copie o link:", texto);
    }
}

function fecharNoticiaModal() {
    document.getElementById("noticiaModal").classList.remove("active");
}

function renderProximosJogos() {
    var hoje = new Date().toISOString().split("T")[0];
    var jogos = getData("jogos")
        .filter(function (j) { return j.data >= hoje; })
        .sort(function (a, b) { return a.data.localeCompare(b.data); })
        .slice(0, 5);

    var list = document.getElementById("nextGamesList");
    if (!list) return;
    list.innerHTML = "";

    if (jogos.length === 0) {
        list.innerHTML = '<div class="empty-state"><div class="empty-state-icon">\uD83D\uDCC5</div><div class="empty-state-text">Nenhum jogo agendado.</div></div>';
        return;
    }

    jogos.forEach(function (j) {
        list.innerHTML += renderGameCard(j);
    });
}

function renderGameCard(j) {
    var dc = formatarDataCurta(j.data);
    var teams = j.timeCasa;
    if (j.timeFora) teams += " x " + j.timeFora;
    var esporte = ESPORTES.find(function (e) { return e.id === j.esporte; });

    var rodadaTxt = j.rodada ? "Rodada " + j.rodada + " &middot; " : "";
    return '<div class="game-card">' +
        '<div class="game-date">' +
            '<div class="game-date-day">' + dc.dia + '</div>' +
            '<div class="game-date-month">' + dc.mes + '</div>' +
        '</div>' +
        '<div class="game-info">' +
            '<div class="game-teams">' + esc(teams) + '</div>' +
            '<div class="game-meta">' + rodadaTxt + (j.hora || "") + (j.hora && j.local ? " - " : "") + esc(j.local || "") + '</div>' +
        '</div>' +
        '<span class="game-sport-badge">' + (esporte ? esporte.icon + " " + esporte.nome : esc(j.esporte)) + '</span>' +
    '</div>';
}

function renderClassificacaoHome() {
    var container = document.getElementById("classificacaoHome");
    if (!container) return;
    var campeonatos = getCampeonatos();
    if (campeonatos.length === 0) { container.innerHTML = ""; return; }
    var camp = campeonatos[0];
    var times = (camp.times || []).slice();
    times.sort(function (a, b) { return b.p - a.p || (b.gp - b.gc) - (a.gp - a.gc); });
    var topTimes = times.slice(0, 5);
    var resultados = (camp.resultados || []).slice();
    resultados.sort(function (a, b) { return (b.data || "").localeCompare(a.data || ""); });
    var ultimosRes = resultados.slice(0, 3);
    if (topTimes.length === 0 && ultimosRes.length === 0) { container.innerHTML = ""; return; }
    var html = '<div class="section-header" style="margin-top:50px;"><h2 class="section-title">' + esc(camp.nome) + '</h2><a href="#" class="section-link" onclick="navegar(\'campeonatos\', event)">Ver completa &rarr;</a></div>';
    html += '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:20px;">';
    if (topTimes.length > 0) {
        html += '<div class="card-panel"><div class="card-panel-header"><h3>Classificacao</h3></div><div class="table-responsive"><table class="standings-table"><thead><tr><th>#</th><th>Time</th><th>P</th><th>J</th><th>V</th><th>E</th><th>D</th><th>SG</th></tr></thead><tbody>';
        topTimes.forEach(function (t, i) {
            var sg = t.gp - t.gc;
            html += '<tr><td>' + (i + 1) + '</td><td>' + esc(t.nome) + '</td><td><strong>' + t.p + '</strong></td><td>' + t.j + '</td><td>' + t.v + '</td><td>' + t.e + '</td><td>' + t.d + '</td><td>' + (sg > 0 ? "+" : "") + sg + '</td></tr>';
        });
        html += '</tbody></table></div></div>';
    }
    if (ultimosRes.length > 0) {
        html += '<div class="card-panel"><div class="card-panel-header"><h3>Ultimos Resultados</h3></div>';
        ultimosRes.forEach(function (r) {
            html += '<div class="result-card"><div class="result-team">' + esc(r.timeCasa) + '</div><div style="text-align:center;"><div class="result-score">' + r.placarCasa + ' x ' + r.placarFora + '</div><div class="result-meta">' + formatarData(r.data) + '</div></div><div class="result-team away">' + esc(r.timeFora) + '</div></div>';
        });
        html += '</div>';
    }
    html += '</div>';
    container.innerHTML = html;
}

function renderArtilheirosHome() {
    // Pegar artilheiros de todos os campeonatos
    var todos = [];
    getCampeonatos().forEach(function (c) {
        (c.artilheiros || []).forEach(function (a) {
            todos.push({ nome: a.nome, time: a.time, gols: a.gols });
        });
    });
    todos.sort(function (a, b) { return b.gols - a.gols; });
    var top5 = todos.slice(0, 5);

    var container = document.getElementById("scorersTable");
    if (!container) return;
    container.innerHTML = "";

    if (top5.length === 0) {
        container.innerHTML = '<div class="empty-state"><div class="empty-state-icon">\u26BD</div><div class="empty-state-text">Nenhum artilheiro registrado.</div></div>';
        return;
    }

    top5.forEach(function (a, i) {
        var rankClass = i === 0 ? "gold" : (i === 1 ? "silver" : (i === 2 ? "bronze" : ""));
        var initials = a.nome.split(" ").map(function (w) { return w[0]; }).join("").substr(0, 2);
        container.innerHTML +=
            '<div class="scorer-row">' +
                '<span class="scorer-rank ' + rankClass + '">' + (i + 1) + '</span>' +
                '<div class="scorer-avatar">' + initials + '</div>' +
                '<div class="scorer-info">' +
                    '<div class="scorer-name">' + esc(a.nome) + '</div>' +
                    '<div class="scorer-team">' + esc(a.time) + '</div>' +
                '</div>' +
                '<div class="scorer-goals">' + a.gols + '</div>' +
            '</div>';
    });
}

// ===== NOTICIAS (PAGINA COMPLETA) =====
var _filtroNoticia = "todas";
var _filtroMonitorPautas = "todas";

function renderNoticias() {
    var noticias = getData("noticias");
    var hoje = new Date().toISOString().split("T")[0];
    if (!isAdmin()) {
        noticias = noticias.filter(function (n) {
            var st = n.status || (n.rascunho ? "rascunho" : "publicada");
            if (st === "rascunho" || st === "revisao") return false;
            if (st === "agendada" && n.dataAgendada && n.dataAgendada > hoje) return false;
            return true;
        });
    }
    noticias.sort(function (a, b) {
        if (a.destaque && !b.destaque) return -1;
        if (!a.destaque && b.destaque) return 1;
        return b.data.localeCompare(a.data);
    });
    if (_filtroNoticia !== "todas") {
        noticias = noticias.filter(function (n) { return n.categoria === _filtroNoticia; });
    }
    if (_buscaNoticia) {
        noticias = noticias.filter(function (n) {
            var texto = (n.titulo + " " + stripHtml(n.corpo) + " " + n.categoria + " " + nomeCidade(n.cidade)).toLowerCase();
            return texto.indexOf(_buscaNoticia) !== -1;
        });
    }

    var grid = document.getElementById("newsFullGrid");
    if (!grid) return;
    grid.innerHTML = "";

    if (noticias.length === 0) {
        grid.innerHTML = '<div class="empty-state"><div class="empty-state-icon">\uD83D\uDCF0</div><div class="empty-state-text">Nenhuma noticia nesta categoria.</div></div>';
        return;
    }

    noticias.forEach(function (n) { grid.innerHTML += renderNewsCard(n); });
    injetarNewsArticleJSONLD(noticias);
}

var _buscaNoticia = "";

function buscarNoticias(termo) {
    _buscaNoticia = termo.toLowerCase().trim();
    renderNoticias();
}

function filtrarNoticias(cat, btn) {
    _filtroNoticia = cat;
    _buscaNoticia = "";
    var searchInput = document.getElementById("newsSearchInput");
    if (searchInput) searchInput.value = "";
    document.querySelectorAll(".news-filters .chip, #secao-noticias .chip").forEach(function (c) { c.classList.remove("active"); });
    if (btn) btn.classList.add("active");
    renderNoticias();
}

function filtrarPorTag(tag) {
    _buscaNoticia = tag.toLowerCase();
    _filtroNoticia = "todas";
    var searchInput = document.getElementById("newsSearchInput");
    if (searchInput) searchInput.value = tag;
    document.querySelectorAll(".news-filters .chip, #secao-noticias .chip").forEach(function (c) { c.classList.remove("active"); });
    navegar("noticias", null);
    renderNoticias();
}

function salvarNoticia() {
    if (!requireAdmin()) return;
    var titulo = document.getElementById("noticiaTitle").value.trim();
    var corpo = sanitizeHtml(document.getElementById("noticiaBody").innerHTML.trim());
    var cat = document.getElementById("noticiaCategoria").value;
    var cidade = document.getElementById("noticiaCidade").value;
    var img = document.getElementById("noticiaImg").value.trim();
    var video = document.getElementById("noticiaVideo").value.trim();
    var fonte = document.getElementById("noticiaFonte").value.trim();
    var autor = document.getElementById("noticiaAutor").value.trim();
    var tagsRaw = document.getElementById("noticiaTags").value.trim();
    var status = document.getElementById("noticiaStatus").value;
    if (!titulo) return showToastAviso("Preencha o titulo.");

    var dataAgendada = document.getElementById("noticiaDataAgendada").value || "";
    var tags = tagsRaw ? tagsRaw.split(",").map(function (t) { return t.trim(); }).filter(function (t) { return t; }) : [];

    var noticias = getData("noticias");
    noticias.push({
        id: gerarId(),
        titulo: titulo,
        corpo: corpo,
        categoria: cat,
        cidade: cidade,
        imagem: img,
        galeria: getGaleriaFotos("noticiaGaleriaItems"),
        video: video,
        fonte: fonte,
        autor: autor,
        tags: tags,
        rascunho: status === "rascunho",
        status: status,
        dataAgendada: dataAgendada,
        data: new Date().toISOString().split("T")[0]
    });
    saveData("noticias", noticias);

    document.getElementById("noticiaTitle").value = "";
    document.getElementById("noticiaBody").innerHTML = "";
    document.getElementById("noticiaImg").value = "";
    document.getElementById("noticiaVideo").value = "";
    document.getElementById("noticiaFonte").value = "";
    document.getElementById("noticiaAutor").value = "";
    document.getElementById("noticiaTags").value = "";
    document.getElementById("noticiaStatus").value = "publicada";
    setGaleriaFotos("noticiaGaleriaItems", []);
    document.getElementById("adminNoticia").style.display = "none";

    renderNoticias();
    renderTicker();
    gerarFeedRSS();
    showToastSave(status === "publicada" ? "Noticia publicada!" : (status === "rascunho" ? "Rascunho salvo!" : "Noticia salva como " + status + "!"));
}

function editarNoticia(id) {
    if (!requireAdmin()) return;
    var noticias = getData("noticias");
    var n = noticias.find(function (x) { return x.id === id; });
    if (!n) return;

    document.getElementById("editNoticiaId").value = n.id;
    document.getElementById("editNoticiaTitle").value = n.titulo || "";
    document.getElementById("editNoticiaBody").innerHTML = n.corpo || "";
    document.getElementById("editNoticiaCategoria").value = n.categoria || "geral";
    document.getElementById("editNoticiaImg").value = n.imagem || "";
    setGaleriaFotos("editNoticiaGaleriaItems", n.galeria || []);
    document.getElementById("editNoticiaVideo").value = n.video || "";
    document.getElementById("editNoticiaFonte").value = n.fonte || "";
    document.getElementById("editNoticiaAutor").value = n.autor || "";
    document.getElementById("editNoticiaTags").value = (n.tags || []).join(", ");
    document.getElementById("editNoticiaCidade").value = n.cidade || "sao-pedro";
    document.getElementById("editNoticiaStatus").value = n.status || (n.rascunho ? "rascunho" : "publicada");
    document.getElementById("editNoticiaDataAgendada").value = n.dataAgendada || "";
    document.getElementById("editNoticiaData").value = n.data || "";

    document.getElementById("editarNoticiaModal").classList.add("active");

    // Re-init upload buttons for the edit modal
    if (typeof CloudUpload !== "undefined" && CloudUpload.init) {
        setTimeout(function () { CloudUpload.init(); }, 100);
    }
}

function salvarEdicaoNoticia() {
    if (!requireAdmin()) return;
    var id = document.getElementById("editNoticiaId").value;
    var noticias = getData("noticias");
    var n = noticias.find(function (x) { return x.id === id; });
    if (!n) return;

    var titulo = document.getElementById("editNoticiaTitle").value.trim();
    if (!titulo) return showToastAviso("Preencha o titulo.");

    n.titulo = titulo;
    n.corpo = sanitizeHtml(document.getElementById("editNoticiaBody").innerHTML.trim());
    n.categoria = document.getElementById("editNoticiaCategoria").value;
    n.imagem = document.getElementById("editNoticiaImg").value.trim();
    n.galeria = getGaleriaFotos("editNoticiaGaleriaItems");
    n.video = document.getElementById("editNoticiaVideo").value.trim();
    n.fonte = document.getElementById("editNoticiaFonte").value.trim();
    n.autor = document.getElementById("editNoticiaAutor").value.trim();
    var tagsRaw = document.getElementById("editNoticiaTags").value.trim();
    n.tags = tagsRaw ? tagsRaw.split(",").map(function (t) { return t.trim(); }).filter(function (t) { return t; }) : [];
    n.cidade = document.getElementById("editNoticiaCidade").value;
    n.status = document.getElementById("editNoticiaStatus").value;
    n.rascunho = n.status === "rascunho";
    n.dataAgendada = document.getElementById("editNoticiaDataAgendada").value || "";
    n.data = document.getElementById("editNoticiaData").value || n.data;

    saveData("noticias", noticias);
    fecharEditarNoticia();
    renderNoticias();
    renderInicio();
    renderTicker();
    gerarFeedRSS();
    showToastSave("Noticia atualizada!");
}

function fecharEditarNoticia() {
    document.getElementById("editarNoticiaModal").classList.remove("active");
}

function toggleDestaque(id) {
    if (!requireAdmin()) return;
    var noticias = getData("noticias");
    var n = noticias.find(function (x) { return x.id === id; });
    if (!n) return;
    n.destaque = !n.destaque;
    saveData("noticias", noticias);
    renderNoticias();
    renderInicio();
}

async function deletarNoticia(id) {
    if (!requireAdmin()) return;
    if (!await showConfirm("Excluir esta noticia?")) return;
    var noticias = getData("noticias").filter(function (n) { return n.id !== id; });
    saveData("noticias", noticias);
    renderNoticias();
    renderInicio();
    renderTicker();
}

// ===== POPUP COBERTURA ESPECIAL (removido - evento ja ocorreu) =====

// ===== PAUTAS DA REDACAO =====
var TEMPLATES_PAUTA = [
    {
        titulo: "Resultado de jogo / rodada",
        categoria: "futebol",
        template: "RESULTADO: [Time A] [X] x [X] [Time B]\n\nData: [data]\nLocal: [local]\nCampeonato: [nome do campeonato]\n\nDestaques da partida:\n- Gols: [jogador] aos [min]\n- Cartoes: [detalhes]\n\nClassificacao atualizada:\n1o - [time] - [pts] pontos\n2o - [time] - [pts] pontos\n\nProximo jogo: [data] - [adversario]"
    },
    {
        titulo: "Cobertura de corrida / prova de atletismo",
        categoria: "corrida",
        template: "CORRIDA: [Nome do evento]\n\nData: [data]\nLocal: [cidade]\nPercurso: [distancia] km\nParticipantes de Sao Pedro: [numero]\n\nResultados - Podio por categoria:\n\nCategoria [faixa etaria]:\n1o - [nome] - [tempo]\n2o - [nome] - [tempo]\n3o - [nome] - [tempo]\n\nEquipe de Sao Pedro recebeu: [trofeu/resultado geral]\n\nAtletas que representaram SP:\n[lista de nomes]\n\nFonte: [organizacao/site do evento]"
    },
    {
        titulo: "Resultado CRV Voleibol",
        categoria: "volei",
        template: "CIRCUITO REGIONAL DE VOLEIBOL - [Etapa/Rodada]\n\nData: [data]\nLocal: [ginasio] - [cidade]\n\nCategoria Adulto:\nSao Pedro [X] x [X] [Adversario]\nSets: [detalhes]\nMelhor jogador: [nome]\n\nCategoria Sub-21 Masculino:\nSao Pedro [X] x [X] [Adversario]\nMelhor jogador: [nome]\n\nCategoria Sub-21 Feminino:\nSao Pedro [X] x [X] [Adversario]\n\nProxima etapa: [data] em [cidade]"
    },
    {
        titulo: "Campeonato de Futsal / Society",
        categoria: "futebol",
        template: "CAMPEONATO MUNICIPAL DE [FUTSAL/SOCIETY] 2026\n\nCategoria: [Sub-9/Sub-11/Sub-13/Sub-15]\nRodada: [numero]\nData: [data]\nLocal: [local]\n\nResultados:\n[Time A] [X] x [X] [Time B]\n[Time C] [X] x [X] [Time D]\n\nClassificacao do grupo:\n[tabela]\n\nDestaques: [gols bonitos, jogadores, publico]"
    },
    {
        titulo: "Evento esportivo / Premiacao",
        categoria: "geral",
        template: "EVENTO: [Nome do evento]\n\nData: [data]\nLocal: [local]\nOrganizacao: Secretaria de Esporte e Lazer\n\nO que aconteceu:\n[descricao]\n\nParticipantes/Premiados:\n- [nome] - [conquista]\n- [nome] - [conquista]\n\nFotos: [coletar no local]\nContato: Marcelo Vieira - (19) 3481-9393"
    },
    {
        titulo: "Perfil de atleta destaque",
        categoria: "geral",
        template: "ATLETA: [Nome completo]\nIdade: [idade]\nEsporte: [modalidade]\nEquipe: [time/EMA]\n\nTrajetoria:\n[como comecou, ha quanto tempo pratica]\n\nPrincipais conquistas:\n- [ano] - [conquista]\n- [ano] - [conquista]\n\nProximos objetivos:\n[metas, competicoes]\n\nFrase do atleta:\n\"[depoimento]\"\n\nFoto: [coletar]"
    },
    {
        titulo: "Resumo semanal do esporte",
        categoria: "geral",
        template: "RESUMO DA SEMANA - [data inicio] a [data fim]\n\nFUTEBOL/FUTSAL:\n- [resultado ou novidade]\n\nVOLEI:\n- [resultado ou novidade]\n\nCORRIDA/ATLETISMO:\n- [resultado ou novidade]\n\nAGENDA DA SEMANA:\n- [dia] - [evento] - [local] - [horario]\n- [dia] - [evento] - [local] - [horario]\n\nDESTAQUE DA SEMANA:\n[atleta ou equipe que se destacou]"
    },
    {
        titulo: "XV Copa Voleibol Adaptado - Proxima rodada",
        categoria: "volei",
        template: "XV COPA DE VOLEIBOL ADAPTADO - [Rodada X]\n\nData: [data]\nLocal: [cidade sede]\nCidades: Sao Pedro, Jundiai, Lencois Paulista, Limeira, Mogi Guacu, Piracicaba, Tatui\n\nResultados Sao Pedro:\nFeminino 58+: SP [X] x [X] [adversario]\nMasculino 58+: SP [X] x [X] [adversario]\nFeminino 68+: SP [X] x [X] [adversario]\nMasculino 68+: SP [X] x [X] [adversario]\n\nClassificacao geral: [posicao]"
    },
    {
        titulo: "Triathlon / Duathlon / Aquathlon",
        categoria: "corrida",
        template: "COPA INTERIOR DE [TRIATHLON/DUATHLON/AQUATHLON]\n\nEtapa: [numero/cidade]\nData: [data]\n\nAtletas de Sao Pedro:\n- [nome] - [categoria] - [colocacao]\n\nResultado geral da equipe SP:\n[posicao entre X municipios]\n\nTrofeus conquistados: [numero]\nAcumulado na temporada: [X] trofeus\n\nSao Pedro ocupa a [X]a posicao geral (de 223 municipios)"
    }
];

function renderTemplatesPauta() {
    var container = document.getElementById("pautasTemplateList");
    if (!container) return;
    container.innerHTML = '<h4 style="font-size:0.85rem;margin-bottom:12px;">Templates prontos</h4>';
    TEMPLATES_PAUTA.forEach(function (t, i) {
        container.innerHTML +=
            '<div class="pauta-template-card">' +
                '<div class="pauta-template-header">' +
                    '<span class="news-card-cat ' + t.categoria + '" style="font-size:0.65rem;">' + t.categoria + '</span>' +
                    '<strong style="font-size:0.85rem;">' + esc(t.titulo) + '</strong>' +
                '</div>' +
                '<div class="pauta-template-actions">' +
                    '<button class="btn btn-sm" onclick="usarTemplate(' + i + ')">Usar como base</button>' +
                    '<button class="btn btn-sm" onclick="copiarTemplate(' + i + ')">Copiar texto</button>' +
                '</div>' +
            '</div>';
    });
}

function usarTemplate(idx) {
    if (!requireAdmin()) return;
    var t = TEMPLATES_PAUTA[idx];
    if (!t) return;
    // Preencher o form de nova noticia
    document.getElementById("noticiaTitle").value = t.titulo;
    document.getElementById("noticiaBody").innerHTML = esc(t.template).replace(/\n/g, '<br>');
    document.getElementById("noticiaCategoria").value = t.categoria;
    // Navegar para noticias e abrir form
    navegar("noticias", null);
    var form = document.getElementById("adminNoticia");
    if (form) form.style.display = "block";
    window.scrollTo({ top: document.body.scrollHeight, behavior: "smooth" });
}

function copiarTemplate(idx) {
    if (!requireAdmin()) return;
    var t = TEMPLATES_PAUTA[idx];
    if (!t) return;
    var texto = t.titulo + "\n\n" + t.template;
    if (navigator.clipboard) {
        navigator.clipboard.writeText(texto).then(function () { showToastSave("Template copiado!"); });
    } else {
        prompt("Copie:", texto);
    }
}

function salvarPauta() {
    if (!requireAdmin()) return;
    var titulo = document.getElementById("pautaTitulo").value.trim();
    var categoria = document.getElementById("pautaCategoria").value;
    var prioridade = document.getElementById("pautaPrioridade").value;
    var notas = document.getElementById("pautaNotas").value.trim();
    var prazo = document.getElementById("pautaPrazo").value;
    if (!titulo) return showToastAviso("Preencha o titulo da pauta.");

    var pautas = getData("pautas");
    pautas.push({
        id: gerarId(),
        titulo: titulo,
        categoria: categoria,
        prioridade: prioridade,
        notas: notas,
        prazo: prazo,
        status: "nova",
        data: new Date().toISOString().split("T")[0]
    });
    saveData("pautas", pautas);
    document.getElementById("pautaTitulo").value = "";
    document.getElementById("pautaData").value = "";
    document.getElementById("pautaDescricao").innerHTML = "";
    document.getElementById("pautaTemplate").value = "";
    document.getElementById("adminPauta").style.display = "none";
    renderPautas();
    showToastSave("Pauta salva!");
}

function avancarStatusPauta(id) {
    if (!requireAdmin()) return;
    var pautas = getData("pautas");
    var p = pautas.find(function (x) { return x.id === id; });
    if (!p) return;
    var ordem = { nova: "em-producao", "em-producao": "concluida", concluida: "nova" };
    p.status = ordem[p.status] || "nova";
    setData("pautas", pautas);
    renderAdminPautas();
}

async function deletarPauta(id) {
    if (!requireAdmin()) return;
    if (!await showConfirm("Excluir pauta?")) return;
    var pautas = getData("pautas").filter(function (x) { return x.id !== id; });
    setData("pautas", pautas);
    renderAdminPautas();
}

function usarPautaComoNoticia(id) {
    if (!requireAdmin()) return;
    var pautas = getData("pautas");
    var p = pautas.find(function (x) { return x.id === id; });
    if (!p) return;
    document.getElementById("noticiaTitle").value = p.titulo;
    document.getElementById("noticiaBody").innerHTML = esc(p.notas || "").replace(/\n/g, '<br>');
    document.getElementById("noticiaCategoria").value = p.categoria;
    navegar("noticias", null);
    var form = document.getElementById("adminNoticia");
    if (form) form.style.display = "block";
    window.scrollTo({ top: document.body.scrollHeight, behavior: "smooth" });
}

function renderAdminPautas() {
    var container = document.getElementById("adminPautasList");
    if (!container) return;
    var pautas = getData("pautas").sort(function (a, b) {
        var prioOrder = { alta: 0, media: 1, baixa: 2 };
        var statusOrder = { nova: 0, "em-producao": 1, concluida: 2 };
        var sa = statusOrder[a.status] || 9;
        var sb = statusOrder[b.status] || 9;
        if (sa !== sb) return sa - sb;
        return (prioOrder[a.prioridade] || 1) - (prioOrder[b.prioridade] || 1);
    });

    if (pautas.length === 0) {
        container.innerHTML = "<p style='color:#8892a4;font-size:0.85rem;'>Nenhuma pauta criada.</p>";
        return;
    }

    container.innerHTML = "";
    pautas.forEach(function (p) {
        var prioColor = { alta: "#ef4444", media: "#d97706", baixa: "#16a34a" };
        var isDone = p.status === "concluida";
        var prazoTxt = p.prazo ? " | Prazo: " + formatarData(p.prazo) : "";
        var statusLabel = { nova: "Nova", "em-producao": "Em Producao", concluida: "Concluida" };
        var statusClass = { nova: "rascunho", "em-producao": "agendada", concluida: "publicada" };

        container.innerHTML +=
            '<div class="pauta-item' + (isDone ? ' pauta-feita' : '') + '">' +
                '<div class="pauta-item-header">' +
                    '<span class="pauta-prio" style="background:' + (prioColor[p.prioridade] || "#999") + ';">' + esc(p.prioridade) + '</span>' +
                    '<span class="admin-news-badge ' + (statusClass[p.status] || "") + '">' + (statusLabel[p.status] || p.status) + '</span>' +
                    '<span class="news-card-cat ' + p.categoria + '" style="font-size:0.6rem;">' + esc(p.categoria) + '</span>' +
                    '<strong style="font-size:0.85rem;' + (isDone ? 'text-decoration:line-through;color:#9ca3af;' : '') + '">' + esc(p.titulo) + '</strong>' +
                '</div>' +
                (p.notas ? '<p style="font-size:0.8rem;color:#64748b;margin:4px 0;white-space:pre-line;">' + esc(p.notas).substring(0, 150) + '</p>' : '') +
                '<div style="font-size:0.7rem;color:#9ca3af;">' + formatarData(p.data) + prazoTxt + '</div>' +
                '<div style="display:flex;gap:6px;margin-top:6px;">' +
                    '<button class="btn btn-sm" onclick="avancarStatusPauta(\'' + p.id + '\')">' +
                        (p.status === "nova" ? "Iniciar" : p.status === "em-producao" ? "Concluir" : "Reabrir") +
                    '</button>' +
                    '<button class="btn btn-sm" onclick="usarPautaComoNoticia(\'' + p.id + '\')">Criar noticia</button>' +
                    '<button class="btn btn-sm" onclick="deletarPauta(\'' + p.id + '\')">Excluir</button>' +
                '</div>' +
            '</div>';
    });
}

// ===== MONITOR DE PAUTAS DA INTERNET =====
var _filtroMonitorPautas = "todas";

function getPautasMonitor() {
    return getData("monitor_pautas");
}

function detectarFontePauta(url, texto) {
    if (url) {
        var u = url.toLowerCase();
        if (u.indexOf("instagram") !== -1) return "instagram";
        if (u.indexOf("facebook") !== -1) return "facebook";
        if (u.indexOf("youtube") !== -1 || u.indexOf("youtu.be") !== -1) return "youtube";
        if (u.indexOf("wa.me") !== -1 || u.indexOf("whatsapp") !== -1) return "whatsapp";
        if (u.indexOf("globo") !== -1 || u.indexOf("ge.") !== -1 || u.indexOf("espn") !== -1) return "site";
    }
    if (texto && texto.length > 20) return "texto";
    return "outro";
}

function detectarEsportePauta(texto, url) {
    var alvo = ((texto || "") + " " + (url || "")).toLowerCase();
    var scores = {};
    ESPORTES.forEach(function (e) {
        var count = 0;
        (e.palavras || [e.nome]).forEach(function (p) {
            if (alvo.indexOf(p.toLowerCase()) !== -1) count++;
        });
        if (count > 0) scores[e.id] = count;
    });
    var best = Object.keys(scores).sort(function (a, b) { return scores[b] - scores[a]; });
    return best.length > 0 ? best[0] : "";
}

function extrairInfoPautaAuto() {
    var texto = document.getElementById("monitorTexto").value.trim();
    var url = document.getElementById("monitorUrl").value.trim();
    var esporte = detectarEsportePauta(texto, url);
    var fonte = detectarFontePauta(url, texto);
    var info = [];
    if (fonte) {
        var nomes = { instagram: "Instagram", facebook: "Facebook", youtube: "YouTube", whatsapp: "WhatsApp", site: "Site de noticias", texto: "Texto proprio", outro: "Outra fonte" };
        info.push("Fonte: " + (nomes[fonte] || fonte));
    }
    if (esporte) {
        var en = ESPORTES.find(function (e) { return e.id === esporte; });
        if (en) info.push("Esporte: " + en.nome);
        document.getElementById("monitorEsporte").value = esporte;
    }
    var el = document.getElementById("monitorAutoInfo");
    var txt = document.getElementById("monitorAutoDetectText");
    if (info.length > 0) {
        el.style.display = "block";
        txt.textContent = info.join(" | ");
    } else {
        el.style.display = "none";
    }
}

function adicionarPautaMonitor() {
    if (!requireAdmin()) return;
    var url = document.getElementById("monitorUrl").value.trim();
    var texto = document.getElementById("monitorTexto").value.trim();
    if (!url && !texto) return showToastAviso("Cole um link ou texto para registrar a pauta.");
    var esporte = detectarEsportePauta(texto, url);
    if (!esporte || document.getElementById("monitorEsporte").value) {
        esporte = document.getElementById("monitorEsporte").value || esporte;
    }
    var lista = getPautasMonitor();
    lista.push({
        id: gerarId(),
        url: url,
        texto: texto,
        titulo: document.getElementById("monitorTitulo") ? document.getElementById("monitorTitulo").value.trim() : "",
        times: document.getElementById("monitorTimes").value.trim(),
        local: document.getElementById("monitorLocal").value.trim(),
        dataEvento: document.getElementById("monitorDataEvento").value,
        esporte: esporte,
        fonte: detectarFontePauta(url, texto),
        prioridade: document.getElementById("monitorPrioridade").value,
        status: "nova",
        data: new Date().toISOString()
    });
    setData("monitor_pautas", lista);
    document.getElementById("monitorUrl").value = "";
    document.getElementById("monitorTexto").value = "";
    document.getElementById("monitorTimes").value = "";
    document.getElementById("monitorLocal").value = "";
    document.getElementById("monitorDataEvento").value = "";
    document.getElementById("monitorEsporte").value = "";
    document.getElementById("monitorAutoInfo").style.display = "none";
    renderMonitorPautas();
    showToastSave("Pauta registrada! Use o botao IA para gerar rascunho automaticamente.");
}

function renderMonitorPautas() {
    var container = document.getElementById("monitorPautasList");
    if (!container) return;
    var lista = getPautasMonitor().sort(function (a, b) {
        var prioOrder = { alta: 0, media: 1, baixa: 2 };
        var statusOrder = { nova: 0, investigando: 1, convertida: 2, descartada: 3 };
        var sa = statusOrder[a.status] || 9;
        var sb = statusOrder[b.status] || 9;
        if (sa !== sb) return sa - sb;
        return (prioOrder[a.prioridade] || 9) - (prioOrder[b.prioridade] || 9);
    });
    if (_filtroMonitorPautas !== "todas") {
        lista = lista.filter(function (p) { return p.status === _filtroMonitorPautas; });
    }
    if (lista.length === 0) {
        container.innerHTML = '<div class="empty-state" style="padding:20px;"><div class="empty-state-icon">&#128269;</div><div class="empty-state-text">Nenhuma pauta encontrada.</div></div>';
        return;
    }
    var fontes = { instagram: 'IG', facebook: 'fb', youtube: 'YT', whatsapp: 'WA', site: 'site', texto: 'texto', outro: '?' };
    var fonteIcone = { instagram: 'IG', facebook: 'fb', youtube: 'YT', whatsapp: 'WA', site: 'site', texto: 'texto', outro: '?' };
    var statusLabels = { nova: 'Nova', investigando: 'Investigando', convertida: 'Convertida', descartada: 'Descartada' };
    var prioLabels = { alta: 'Alta', media: 'Media', baixa: 'Baixa' };
    var html = "";
    lista.forEach(function (p) {
        var fonteBadge = p.fonte ? '<span class="monitor-pauta-fonte ' + p.fonte + '">' + (fonteIcone[p.fonte] || "?") + "</span>" : "";
        var statusBadge = '<span class="monitor-pauta-badge" style="background:' + (p.status === "nova" ? "#eff6ff" : p.status === "investigando" ? "#fffbeb" : p.status === "convertida" ? "#f0fdf4" : "#f1f5f9") + ";color:" + (p.status === "nova" ? "#2563eb" : p.status === "investigando" ? "#d97706" : p.status === "convertida" ? "#16a34a" : "#94a3b8") + ';">' + (statusLabels[p.status] || p.status) + "</span>";
        var prioBadge = '<span class="monitor-pauta-badge prio-' + p.prioridade + '">' + (prioLabels[p.prioridade] || p.prioridade) + "</span>";
        var meta = "";
        if (p.times) meta += '<span>&#9917; ' + esc(p.times) + "</span>";
        if (p.local) meta += '<span>&#128205; ' + esc(p.local) + "</span>";
        if (p.dataEvento) meta += '<span>&#128197; ' + formatarData(p.dataEvento) + "</span>";
        if (p.esporte) {
            var en = ESPORTES.find(function (e) { return e.id === p.esporte; });
            if (en) meta += '<span>&#127944; ' + en.nome + "</span>";
        }
        var textoPreview = p.texto ? p.texto.substring(0, 150) : "";
        var statusActions = "";
        if (p.status === "nova") statusActions += '<button class="btn btn-sm" onclick="alterarStatusPautaMonitor(\'' + p.id + "','investigando'" + ')">Investigando</button>';
        if (p.status !== "convertida" && p.status !== "descartada") {
            statusActions += '<button class="btn btn-sm" onclick="converterPautaMonitorParaNoticia(\'' + p.id + "')\">Criar noticia</button>";
            statusActions += '<button class="btn btn-sm btn-ia" onclick="gerarRascunhoComIA(\'' + p.id + "')\" title=\"Gerar rascunho com IA\">&#129302; IA</button>";
        }
        if (p.status !== "descartada") statusActions += '<button class="btn btn-sm btn-danger" onclick="deletarPautaMonitor(\'' + p.id + "')\">Descartar</button>";
        html += '<div class="monitor-pauta-card status-' + p.status + '">';
        html += '<div style="display:flex;flex-direction:column;gap:4px;align-items:center;min-width:40px;">' + prioBadge + statusBadge + "</div>";
        html += '<div class="monitor-pauta-body">';
        html += '<div style="display:flex;gap:6px;align-items:center;margin-bottom:4px;">' + fonteBadge + "</div>";
        if (p.titulo) html += '<div class="monitor-pauta-titulo">' + esc(p.titulo) + "</div>";
        else if (p.url) html += '<div class="monitor-pauta-titulo" style="font-weight:400;font-size:0.8rem;color:var(--azul-medio);word-break:break-all;">' + esc(p.url) + "</div>";
        if (meta) html += '<div class="monitor-pauta-meta">' + meta + "</div>";
        if (textoPreview) html += '<div class="monitor-pauta-texto">' + esc(textoPreview) + "</div>";
        if (p.url) {
            var infoDetectada = "";
            if (p.fonte) infoDetectada += "Fonte: " + p.fonte + ". ";
            if (p.esporte) {
                var en = ESPORTES.find(function (e) { return e.id === p.esporte; });
                if (en) infoDetectada += "Esporte detectado: " + en.nome + ".";
            }
            if (infoDetectada) html += '<div class="monitor-pauta-info-detectada">&#128200; ' + infoDetectada + "</div>";
        }
        html += '<div class="monitor-pauta-actions">' + statusActions + "</div>";
        html += "</div></div>";
    });
    container.innerHTML = html;
    document.getElementById("monitorFiltroTodas") && document.getElementById("monitorFiltroTodas").classList.toggle("active", _filtroMonitorPautas === "todas");
}

function alterarStatusPautaMonitor(id, status) {
    if (!requireAdmin()) return;
    var lista = getPautasMonitor();
    var p = lista.find(function (x) { return x.id === id; });
    if (!p) return;
    p.status = status;
    setData("monitor_pautas", lista);
    renderMonitorPautas();
    showToastSave("Status atualizado.");
}

function converterPautaMonitorParaNoticia(id) {
    if (!requireAdmin()) return;
    var lista = getPautasMonitor();
    var p = lista.find(function (x) { return x.id === id; });
    if (!p) return showToastAviso("Pauta nao encontrada.");
    var corpo = p.texto || "";
    if (p.times) corpo = "Times: " + p.times + "\n\n" + corpo;
    if (p.local) corpo = "Local: " + p.local + "\n" + corpo;
    if (p.dataEvento) corpo = "Data do evento: " + formatarData(p.dataEvento) + "\n" + corpo;
    if (p.url) corpo += "\n\nFonte: " + p.url;
    p.status = "convertida";
    setData("monitor_pautas", lista);
    navegar("noticias", null);
    document.getElementById("noticiaTitle").value = p.titulo || "";
    document.getElementById("noticiaBody").innerHTML = esc(corpo).replace(/\n/g, "<br>");
    if (p.esporte) document.getElementById("noticiaCategoria").value = p.esporte;
    var form = document.getElementById("adminNoticia");
    if (form) form.style.display = "block";
    window.scrollTo({ top: document.body.scrollHeight, behavior: "smooth" });
    showToastSave("Pauta enviada para o editor!");
}

function deletarPautaMonitor(id) {
    if (!requireAdmin()) return;
    var lista = getPautasMonitor().filter(function (x) { return x.id !== id; });
    setData("monitor_pautas", lista);
    renderMonitorPautas();
    showToastSave("Pauta descartada.");
}

function filtrarMonitorPautas(filtro, btn) {
    _filtroMonitorPautas = filtro;
    document.querySelectorAll("#monitorPautasList .chip, .monitor-pauta-form + .chip").forEach(function (c) { c.classList.remove("active"); });
    if (btn) btn.classList.add("active");
    renderMonitorPautas();
}

// ===== GERADOR DE RASCUNHO COM IA (GEMINI) =====
var EDGE_FN_URL = SupaDB.getConfig().url + "/functions/v1/hyper-responder";

function getChaveIA() {
    try { return localStorage.getItem("esp_gemini_key") || ""; } catch (e) { return ""; }
}

function renderConfigIA() {
    var container = document.getElementById("configIAContainer");
    if (!container) return;
    var key = getChaveIA();
    var input = document.getElementById("geminiApiKey");
    if (input) input.value = key;
    var status = document.getElementById("geminiKeyStatus");
    if (status) {
        if (key) {
            var masked = key.substring(0, 6) + "..." + key.substring(key.length - 4);
            status.innerHTML = '&#9989; Chave configurada: <code style="background:var(--cinza-100);padding:2px 6px;border-radius:3px;font-size:0.75rem;">' + esc(masked) + '</code>';
        } else {
            status.innerHTML = '<span style="color:#ef4444;">&#9888; Nenhuma chave configurada. O botao "IA" no Monitor de Pautas nao funcionara.</span>';
        }
    }
}

function salvarChaveIA() {
    if (!requireAdmin()) return;
    var key = document.getElementById("geminiApiKey").value.trim();
    if (!key) return showToastAviso("Cole sua chave da API Gemini.");
    if (key.length < 10) return showToastAviso("Chave invalida. Verifique se copiou a chave completa do Google AI Studio.");
    try { localStorage.setItem("esp_gemini_key", key); } catch (e) {}
    renderConfigIA();
    showToastSave("Chave da API Gemini salva!");
}

function decodeHtmlEntities(s) {
    if (!s) return "";
    var t = document.createElement("textarea");
    t.innerHTML = s;
    return t.value;
}

async function gerarRascunhoComIA(id) {
    if (!requireAdmin()) return;
    var apiKey = getChaveIA();
    if (!apiKey) return showToastAviso("Configure a chave da API Gemini no admin > Sobre > Configuracao de IA.");

    var lista = getPautasMonitor();
    var p = lista.find(function (x) { return x.id === id; });
    if (!p) return showToastAviso("Pauta nao encontrada.");

    var btn = event && event.target ? event.target : null;
    if (btn) { btn.disabled = true; btn.textContent = "Aguarde..."; }
    showLoading();

    try {
        var conteudoLink = "";
        if (p.url) {
            try {
                showToastAviso("Buscando conteudo do link via Edge Function...");
                var edgeResp = await fetch(EDGE_FN_URL, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ url: p.url })
                });

                if (edgeResp.ok) {
                    var edgeData = await edgeResp.json();

                    if (edgeData.content) {
                        var raw = edgeData.content;
                        if (/instagram\.com\/(p|reel|tv)\//i.test(p.url)) {

                            var igTitle = raw.match(/<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)["']/i);
                            var igDesc = raw.match(/<meta[^>]+property=["']og:description["'][^>]+content=["']([^"']+)["']/i);
                            var igImg = raw.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i);

                            var parts = [];
                            if (igTitle) parts.push(decodeHtmlEntities(igTitle[1]));
                            if (igDesc) parts.push(decodeHtmlEntities(igDesc[1]));
                            if (igImg) parts.push("Imagem: " + igImg[1]);
                            conteudoLink = parts.join("\n\n").substring(0, 5000);
                        } else {

                            conteudoLink = stripHtml(raw).substring(0, 5000);
                        }
                    }
                }
            } catch (e) {

            }
        }
        // 2) Constroi prompt
        var prompt = "Voce e um jornalista esportivo do portal Esporte Sao Pedro.\n";
        prompt += "Escreva uma noticia esportiva completa em portugues brasileiro.\n\n";
        prompt += "--- DADOS DA PAUTA ---\n";
        if (p.titulo) prompt += "Titulo/Assunto: " + p.titulo + "\n";
        if (p.times) prompt += "Times: " + p.times + "\n";
        if (p.local) prompt += "Local: " + p.local + "\n";
        if (p.dataEvento) prompt += "Data: " + p.dataEvento + "\n";
        if (p.esporte) {
            var en = ESPORTES.find(function (e) { return e.id === p.esporte; });
            prompt += "Esporte: " + (en ? en.nome : p.esporte) + "\n";
        }
        if (p.fonte) prompt += "Fonte: " + p.fonte + "\n";
        if (conteudoLink) prompt += "\n--- CONTEUDO ORIGINAL (extraido do link) ---\n" + conteudoLink + "\n";
        if (p.texto) prompt += "\n--- OBSERVACOES DO AUTOR ---\n" + p.texto + "\n";
        prompt += "\n--- INSTRUCOES ---\n";
        if (conteudoLink) prompt += "Reescreva o conteudo acima como uma noticia propria do portal.\n";
        else if (p.url) prompt += "O link nao pôde ser acessado. Escreva baseado nos dados disponiveis.\n";
        prompt += "Formato:\n";
        prompt += "TITULO: (titulo chamativo)\n";
        prompt += "Corpo da noticia com lead, desenvolvimento e conclusao.\n";
        prompt += "Use tom imparcial e linguagem clara.\n";
        prompt += "Retorne APENAS o conteudo (titulo + corpo).";

        // 3) Chama Gemini via Edge Function

        var resposta = await chamarGeminiAPI(prompt, apiKey);


        if (resposta === "QUOTA_EXCEDIDA") {
            hideLoading();
            showToastErro("Limite da API Gemini excedido. Crie uma chave nova em https://aistudio.google.com/apikey ou aguarde o reset diario.");
            if (btn) { btn.disabled = false; btn.innerHTML = "&#129302; IA"; }
            preencherFormPauta(p);
            return;
        }

        if (!resposta) {
            hideLoading();
            showToastErro("IA nao retornou conteudo. Os dados da pauta ja estao no editor.");
            if (btn) { btn.disabled = false; btn.innerHTML = "&#129302; IA"; }
            preencherFormPauta(p);
            return;
        }

        // Extrair titulo e corpo
        var tituloIA = p.titulo || "";
        var corpoIA = resposta;
        var matchT = resposta.match(/TITULO:\s*(.+?)(?:\n|$)/i);
        if (matchT) {
            tituloIA = matchT[1].trim();
            corpoIA = resposta.replace(/TITULO:\s*.+?(?:\n|$)/i, "").trim();
        } else {
            var lines = resposta.split("\n");
            var first = lines[0].replace(/^["*#\s]+|["*\s]+$/g, "").trim();
            if (first.length > 5 && first.length < 200) tituloIA = first;
        }

        // Marcar como convertida e preencher form
        p.status = "convertida";
        setData("monitor_pautas", lista);


        try {
            navegar("noticias", null);
            document.getElementById("noticiaTitle").value = tituloIA || "";
            document.getElementById("noticiaBody").innerHTML = esc(corpoIA).replace(/\n/g, "<br>");
            if (p.esporte) document.getElementById("noticiaCategoria").value = p.esporte;
            var form = document.getElementById("adminNoticia");
            if (form) form.style.display = "block";
            window.scrollTo({ top: document.body.scrollHeight, behavior: "smooth" });
            showToastSave("Rascunho gerado por IA! Revise e publique.");
        } catch (innerErr) {

            preencherFormPauta(p);
        }
    } catch (err) {

        showToastErro("IA falhou: " + err.message);
        try { preencherFormPauta(p); } catch (e2) {

            alert("Erro ao navegar para Noticias: " + e2.message + ". Recarregue a pagina e tente novamente.");
        }
    } finally {
        if (btn) { btn.disabled = false; btn.innerHTML = "&#129302; IA"; }
        hideLoading();
    }
}

function preencherFormPauta(p) {
    var corpo = p.texto || "";
    if (p.times) corpo = "Times: " + p.times + "\n\n" + corpo;
    if (p.local) corpo = "Local: " + p.local + "\n" + corpo;
    if (p.dataEvento) corpo = "Data do evento: " + formatarData(p.dataEvento) + "\n" + corpo;
    if (p.url) corpo = "Link: " + p.url + (corpo ? "\n\n" + corpo : "");
    navegar("noticias", null);
    document.getElementById("noticiaTitle").value = p.titulo || (p.fonte ? "Via " + p.fonte : "Link");
    document.getElementById("noticiaBody").innerHTML = esc(corpo).replace(/\n/g, "<br>");
    if (p.esporte) document.getElementById("noticiaCategoria").value = p.esporte;
    var form = document.getElementById("adminNoticia");
    if (form) form.style.display = "block";
    window.scrollTo({ top: document.body.scrollHeight, behavior: "smooth" });
}

async function chamarGeminiAPI(prompt, apiKey) {
    try {
        var resp = await fetch(EDGE_FN_URL, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ prompt: prompt, apiKey: apiKey })
        });

        if (resp.status === 429) {
            showToastErro("Limite da API Gemini excedido. Aguarde 1 minuto e tente novamente.");
            return null;
        }

        if (!resp.ok) {
            var errTxt = await resp.text();
            showToastErro("Erro na API: " + errTxt.substring(0, 150));
            return null;
        }

        var data = await resp.json();

        if (data.error && data.error.code === 429) {
            return "QUOTA_EXCEDIDA";
        }
        if (data.text) {
            return data.text;
        }
        if (data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts) {
            return data.candidates[0].content.parts.map(function (p) { return p.text; }).join("\n");
        }
        if (data.response) {
            return typeof data.response === "string" ? data.response : JSON.stringify(data.response);
        }
        if (data.error) {
            showToastErro("Gemini: " + (data.error.message || JSON.stringify(data.error)));
            return null;
        }
        showToastErro("Resposta inesperada da API. Veja o console (F12).");
        return null;
    } catch (e) {
        showToastErro("Conexao com Edge Function falhou: " + e.message);
        return null;
    }
}

// ===== ENQUETES / VOTACOES =====
function renderEnqueteHome() {
    var container = document.getElementById("enqueteHome");
    if (!container) return;
    var enquetes = getData("enquetes").filter(function (e) { return e.ativa; });
    if (enquetes.length === 0) { container.innerHTML = ""; return; }

    var e = enquetes[enquetes.length - 1]; // ultima enquete ativa
    var totalVotos = 0;
    e.opcoes.forEach(function (o) { totalVotos += (o.votos || 0); });
    var jaVotou = localStorage.getItem("esp_voto_" + e.id);

    var html = '<div class="section-header"><h2 class="section-title">Enquete</h2></div>';
    html += '<div class="enquete-card">';
    html += '<h3 class="enquete-pergunta">' + esc(e.pergunta) + '</h3>';

    e.opcoes.forEach(function (o, i) {
        var pct = totalVotos > 0 ? Math.round((o.votos || 0) / totalVotos * 100) : 0;
        if (jaVotou) {
            var isVoted = (jaVotou == i) ? ' enquete-voted' : '';
            html += '<div class="enquete-opcao enquete-resultado' + isVoted + '">' +
                '<div class="enquete-barra" style="width:' + pct + '%"></div>' +
                '<span class="enquete-texto">' + esc(o.texto) + '</span>' +
                '<span class="enquete-pct">' + pct + '%</span>' +
            '</div>';
        } else {
            html += '<button class="enquete-opcao enquete-btn" onclick="votarEnquete(\'' + e.id + '\',' + i + ')">' +
                esc(o.texto) + '</button>';
        }
    });

    html += '<div class="enquete-total">' + totalVotos + ' voto' + (totalVotos !== 1 ? 's' : '') + '</div>';
    html += '</div>';
    container.innerHTML = html;
}

function votarEnquete(id, opcaoIdx) {
    var enquetes = getData("enquetes");
    var e = enquetes.find(function (x) { return x.id === id; });
    if (!e) return;
    e.opcoes[opcaoIdx].votos = (e.opcoes[opcaoIdx].votos || 0) + 1;
    setData("enquetes", enquetes);
    localStorage.setItem("esp_voto_" + id, opcaoIdx);
    renderEnqueteHome();
}

function salvarEnquete() {
    if (!requireAdmin()) return;
    var pergunta = document.getElementById("enquetePergunta").value.trim();
    var opcoesRaw = document.getElementById("enqueteOpcoes").value.trim();
    if (!pergunta || !opcoesRaw) return showToastAviso("Preencha pergunta e opcoes.");

    var opcoes = opcoesRaw.split("\n").filter(function (l) { return l.trim(); }).map(function (l) {
        return { texto: l.trim(), votos: 0 };
    });
    if (opcoes.length < 2) return showToastAviso("Minimo 2 opcoes.");

    var enquetes = getData("enquetes");
    enquetes.push({
        id: gerarId(),
        pergunta: pergunta,
        opcoes: opcoes,
        ativa: true,
        data: new Date().toISOString().split("T")[0]
    });
    setData("enquetes", enquetes);

    document.getElementById("enquetePergunta").value = "";
    document.getElementById("enqueteOpcoes").value = "";
    renderAdminEnquetes();
    renderEnqueteHome();
    showToastSave("Enquete criada!");
}

function encerrarEnquete(id) {
    if (!requireAdmin()) return;
    var enquetes = getData("enquetes");
    var e = enquetes.find(function (x) { return x.id === id; });
    if (e) e.ativa = false;
    setData("enquetes", enquetes);
    renderAdminEnquetes();
    renderEnqueteHome();
}

async function deletarEnquete(id) {
    if (!requireAdmin()) return;
    if (!await showConfirm("Excluir enquete?")) return;
    var enquetes = getData("enquetes").filter(function (x) { return x.id !== id; });
    setData("enquetes", enquetes);
    renderAdminEnquetes();
    renderEnqueteHome();
}

function toggleParciais(id) {
    var el = document.getElementById("parciais_" + id);
    if (el) el.style.display = el.style.display === "none" ? "block" : "none";
}

function renderAdminEnquetes() {
    var container = document.getElementById("adminEnqueteList");
    if (!container) return;
    var enquetes = getData("enquetes").sort(function (a, b) { return b.data.localeCompare(a.data); });
    if (enquetes.length === 0) { container.innerHTML = "<p style='color:#8892a4;font-size:0.85rem;'>Nenhuma enquete.</p>"; return; }

    container.innerHTML = "";
    enquetes.forEach(function (e) {
        var total = 0;
        e.opcoes.forEach(function (o) { total += (o.votos || 0); });
        var status = e.ativa ? '<span style="color:#16a34a;font-weight:700;">Ativa</span>' : '<span style="color:#8892a4;">Encerrada</span>';

        var opcoesHtml = "";
        e.opcoes.forEach(function (o, i) {
            var pct = total > 0 ? Math.round((o.votos || 0) / total * 100) : 0;
            opcoesHtml +=
                '<div style="margin-top:8px;">' +
                    '<div style="display:flex;justify-content:space-between;font-size:0.82rem;margin-bottom:2px;">' +
                        '<span>' + esc(o.texto) + '</span>' +
                        '<span><strong>' + (o.votos || 0) + '</strong> voto' + ((o.votos || 0) !== 1 ? 's' : '') + ' (' + pct + '%)</span>' +
                    '</div>' +
                    '<div style="height:8px;background:var(--cinza-100);border-radius:4px;overflow:hidden;">' +
                        '<div style="height:100%;width:' + pct + '%;background:linear-gradient(90deg,var(--azul),var(--dourado));border-radius:4px;transition:width 0.3s;"></div>' +
                    '</div>' +
                '</div>';
        });

        container.innerHTML +=
            '<div style="padding:14px;border:1px solid var(--cinza-200);border-radius:8px;margin-bottom:12px;">' +
                '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">' +
                    '<strong>' + esc(e.pergunta) + '</strong>' +
                    '<span>' + status + ' &middot; <strong>' + total + '</strong> voto' + (total !== 1 ? 's' : '') + '</span>' +
                '</div>' +
                '<div id="parciais_' + e.id + '" style="display:none;">' + opcoesHtml + '</div>' +
                '<div style="margin-top:10px;">' +
                    '<button class="btn btn-sm" onclick="toggleParciais(\'' + e.id + '\')">Ver Parciais</button> ' +
                    (e.ativa ? '<button class="btn btn-sm" onclick="encerrarEnquete(\'' + e.id + '\')">Encerrar</button> ' : '') +
                    '<button class="btn btn-sm" style="background:#c41e3a;color:#fff;border:1px solid #c41e3a;" onclick="deletarEnquete(\'' + e.id + '\')">Excluir</button>' +
                '</div>' +
            '</div>';
    });
}

// ===== PLACAR AO VIVO =====
function atualizarPlacar() {
    if (!requireAdmin()) return;
    var timeCasa = document.getElementById("placarTimeCasa").value.trim();
    var timeFora = document.getElementById("placarTimeFora").value.trim();
    var golsCasa = parseInt(document.getElementById("placarGolsCasa").value) || 0;
    var golsFora = parseInt(document.getElementById("placarGolsFora").value) || 0;
    var minuto = document.getElementById("placarMinuto").value.trim();
    var esporte = document.getElementById("placarEsporte").value;
    if (!timeCasa || !timeFora) return showToastAviso("Preencha os dois times.");

    setData("placar_vivo", {
        timeCasa: timeCasa,
        timeFora: timeFora,
        golsCasa: golsCasa,
        golsFora: golsFora,
        minuto: minuto,
        esporte: esporte,
        ativo: true
    });
    renderPlacarAoVivo();
    showToastSave("Placar atualizado!");
}

function encerrarPlacar() {
    if (!requireAdmin()) return;
    setData("placar_vivo", { ativo: false });
    renderPlacarAoVivo();
}

function renderPlacarAoVivo() {
    var container = document.getElementById("placarAoVivoHome");
    if (!container) return;
    var p = getData("placar_vivo");
    if (!p || !p.ativo) { container.innerHTML = ""; return; }

    container.innerHTML =
        '<div class="section-header" style="margin-top:50px;">' +
            '<h2 class="section-title">Placar ao Vivo</h2>' +
        '</div>' +
        '<div class="placar-vivo-card">' +
            '<div class="placar-badge-live">AO VIVO</div>' +
            '<div class="placar-times">' +
                '<div class="placar-time">' +
                    '<span class="placar-time-nome">' + esc(p.timeCasa) + '</span>' +
                    '<span class="placar-gols">' + p.golsCasa + '</span>' +
                '</div>' +
                '<div class="placar-vs">x</div>' +
                '<div class="placar-time">' +
                    '<span class="placar-gols">' + p.golsFora + '</span>' +
                    '<span class="placar-time-nome">' + esc(p.timeFora) + '</span>' +
                '</div>' +
            '</div>' +
            '<div class="placar-minuto">' + esc(p.minuto || "") + '</div>' +
        '</div>';
}

// ===== RESUMO DA SEMANA =====
function salvarResumo() {
    if (!requireAdmin()) return;
    var titulo = document.getElementById("resumoTitulo").value.trim();
    var corpo = sanitizeHtml(document.getElementById("resumoCorpo").innerHTML.trim());
    if (!titulo) return showToastAviso("Preencha o titulo.");

    var resumos = getData("resumos");
    resumos.push({
        id: gerarId(),
        titulo: titulo,
        corpo: corpo,
        data: new Date().toISOString().split("T")[0]
    });
    saveData("resumos", resumos);

    document.getElementById("resumoTitulo").value = "";
    document.getElementById("resumoCorpo").innerHTML = "";
    renderResumoSemana();
    renderAdminResumos();
    showToastSave("Resumo publicado!");
}

async function deletarResumo(id) {
    if (!requireAdmin()) return;
    if (!await showConfirm("Excluir resumo?")) return;
    var resumos = getData("resumos").filter(function (r) { return r.id !== id; });
    setData("resumos", resumos);
    renderResumoSemana();
    renderAdminResumos();
}

function renderResumoSemana() {
    var container = document.getElementById("resumoSemanaHome");
    if (!container) return;
    var resumos = getData("resumos").sort(function (a, b) { return b.data.localeCompare(a.data); });
    if (resumos.length === 0) { container.innerHTML = ""; return; }

    var r = resumos[0]; // mais recente
    container.innerHTML =
        '<div class="section-header"><h2 class="section-title">Resumo da Semana</h2></div>' +
        '<div class="resumo-card">' +
            '<h3 class="resumo-titulo">' + esc(r.titulo) + '</h3>' +
            '<div class="resumo-data">' + formatarData(r.data) + '</div>' +
            '<div class="resumo-corpo">' + sanitizeHtml(r.corpo) + '</div>' +
        '</div>';
}

function renderAdminResumos() {
    var container = document.getElementById("adminResumoList");
    if (!container) return;
    var resumos = getData("resumos").sort(function (a, b) { return b.data.localeCompare(a.data); });
    if (resumos.length === 0) { container.innerHTML = ""; return; }

    container.innerHTML = "";
    resumos.forEach(function (r) {
        container.innerHTML +=
            '<div style="padding:8px 12px;border:1px solid var(--cinza-200);border-radius:6px;margin-bottom:6px;display:flex;justify-content:space-between;align-items:center;">' +
                '<span style="font-size:0.85rem;">' + esc(r.titulo) + ' - ' + formatarData(r.data) + '</span>' +
                '<button class="btn btn-sm" onclick="deletarResumo(\'' + r.id + '\')">Excluir</button>' +
            '</div>';
    });
}

// ===== CONQUISTAS / QUADRO DE MEDALHAS =====
function renderConquistas() {
    var conquistas = getData("conquistas").sort(function (a, b) { return b.data.localeCompare(a.data); });
    var grid = document.getElementById("conquistasGrid");
    if (!grid) return;
    grid.innerHTML = "";

    if (conquistas.length === 0) {
        grid.innerHTML = '<div class="empty-state"><div class="empty-state-icon">&#127942;</div><div class="empty-state-text">Nenhuma conquista registrada ainda.</div></div>';
        return;
    }

    conquistas.forEach(function (c) {
        var medalhaIcon = { ouro: "&#129351;", prata: "&#129352;", bronze: "&#129353;", destaque: "&#11088;" };
        var medalhaClass = c.medalha || "destaque";
        var icon = medalhaIcon[medalhaClass] || "&#11088;";

        var adminBtn = isAdmin()
            ? '<button class="btn btn-sm" style="margin-top:8px;font-size:0.7rem;" onclick="deletarConquista(\'' + c.id + '\')">Excluir</button>'
            : '';

        grid.innerHTML +=
            '<div class="conquista-card conquista-' + medalhaClass + '">' +
                '<div class="conquista-medalha">' + icon + '</div>' +
                '<div class="conquista-info">' +
                    '<h3 class="conquista-titulo">' + esc(c.titulo) + '</h3>' +
                    '<p class="conquista-atleta">' + esc(c.atleta) + '</p>' +
                    '<p class="conquista-detalhe">' + esc(c.evento || "") + (c.local ? " - " + esc(c.local) : "") + '</p>' +
                    '<span class="conquista-data">' + formatarData(c.data) + '</span>' +
                    adminBtn +
                '</div>' +
            '</div>';
    });
}

function salvarConquista() {
    if (!requireAdmin()) return;
    var titulo = document.getElementById("conquistaTitulo").value.trim();
    var atleta = document.getElementById("conquistaAtleta").value.trim();
    var esporte = document.getElementById("conquistaEsporte").value;
    var medalha = document.getElementById("conquistaMedalha").value;
    var evento = document.getElementById("conquistaEvento").value.trim();
    var local = document.getElementById("conquistaLocal").value.trim();
    var data = document.getElementById("conquistaData").value;
    if (!titulo || !atleta) return showToastAviso("Preencha titulo e atleta.");

    var conquistas = getData("conquistas");
    conquistas.push({
        id: gerarId(),
        titulo: titulo,
        atleta: atleta,
        esporte: esporte,
        medalha: medalha,
        evento: evento,
        local: local,
        data: data || new Date().toISOString().split("T")[0]
    });
    saveData("conquistas", conquistas);

    document.getElementById("conquistaTitulo").value = "";
    document.getElementById("conquistaAtleta").value = "";
    document.getElementById("conquistaEvento").value = "";
    document.getElementById("conquistaLocal").value = "";
    document.getElementById("conquistaData").value = "";
    document.getElementById("adminConquista").style.display = "none";
    renderConquistas();
    showToastSave("Conquista registrada!");
}

async function deletarConquista(id) {
    if (!requireAdmin()) return;
    if (!await showConfirm("Excluir conquista?")) return;
    var conquistas = getData("conquistas").filter(function (c) { return c.id !== id; });
    setData("conquistas", conquistas);
    renderConquistas();
}

// ===== TIMES / EQUIPES =====
function renderTimes() {
    var container = document.getElementById("timesGrid");
    if (!container) return;
    var times = getData("times");
    if (times.length === 0) { container.innerHTML = ""; return; }

    var html = '<div class="section-header" style="margin-bottom:20px;"><h2 class="section-title" style="font-size:1.1rem;">Times e Equipes</h2></div>';
    html += '<div class="times-grid">';
    times.forEach(function (t) {
        var esporte = ESPORTES.find(function (e) { return e.id === t.esporte; });
        var icon = esporte ? esporte.icon : "&#9917;";
        var logo = t.logo
            ? '<img src="' + esc(t.logo) + '" alt="' + esc(t.nome) + '" class="time-logo" loading="lazy">'
            : '<div class="time-logo time-logo-placeholder">' + icon + '</div>';

        html +=
            '<div class="time-card" onclick="abrirLinktree(\'' + t.id + '\',\'time\')" style="cursor:pointer;">' +
                logo +
                '<div class="time-info">' +
                    '<h3 class="time-nome">' + esc(t.nome) + '</h3>' +
                    '<span class="time-esporte">' + (esporte ? esporte.nome : esc(t.esporte)) + '</span>' +
                    (t.descricao ? '<p class="time-desc">' + esc(t.descricao).substring(0, 120) + '</p>' : '') +
                    renderRedesBadge(t.redes) +
                '</div>' +
            '</div>';
    });
    html += '</div>';
    container.innerHTML = html;
}

var _editandoTimeId = null;

function salvarTime() {
    if (!requireAdmin()) return;
    var nome = document.getElementById("timeNome").value.trim();
    var esporte = document.getElementById("timeEsporte").value;
    var logo = document.getElementById("timeLogo").value.trim();
    var descricao = document.getElementById("timeDescricao").value.trim();
    if (!nome) return showToastAviso("Preencha o nome do time.");

    var times = getData("times");
    var redes = {
        instagram: document.getElementById("timeInsta").value.trim(),
        facebook: document.getElementById("timeFace").value.trim(),
        youtube: document.getElementById("timeYoutube").value.trim(),
        whatsapp: document.getElementById("timeWhatsapp").value.trim(),
        site: document.getElementById("timeSite").value.trim()
    };

    if (_editandoTimeId) {
        var idx = times.findIndex(function (t) { return t.id === _editandoTimeId; });
        if (idx !== -1) {
            times[idx].nome = nome;
            times[idx].esporte = esporte;
            times[idx].logo = logo;
            times[idx].descricao = descricao;
            times[idx].redes = redes;
        }
        _editandoTimeId = null;
    } else {
        times.push({
            id: gerarId(),
            nome: nome,
            esporte: esporte,
            logo: logo,
            descricao: descricao,
            redes: redes
        });
    }
    saveData("times", times);

    document.getElementById("timeNome").value = "";
    document.getElementById("timeLogo").value = "";
    document.getElementById("timeDescricao").value = "";
    document.getElementById("timeEsporte").value = "futebol";
    ["timeInsta","timeFace","timeYoutube","timeWhatsapp","timeSite"].forEach(function (id) { document.getElementById(id).value = ""; });
    document.getElementById("btnSalvarTime").textContent = "Cadastrar Time";
    renderTimes();
    renderAdminTimes();
    showToastSave(_editandoTimeId ? "Time atualizado!" : "Time cadastrado!");
}

async function deletarTime(id) {
    if (!requireAdmin()) return;
    if (!await showConfirm("Excluir time?")) return;
    var times = getData("times").filter(function (t) { return t.id !== id; });
    setData("times", times);
    renderTimes();
    renderAdminTimes();
}

function editarTime(id) {
    if (!requireAdmin()) return;
    var times = getData("times");
    var t = times.find(function (x) { return x.id === id; });
    if (!t) return;

    document.getElementById("timeNome").value = t.nome;
    document.getElementById("timeEsporte").value = t.esporte || "futebol";
    document.getElementById("timeLogo").value = t.logo || "";
    document.getElementById("timeDescricao").value = t.descricao || "";
    document.getElementById("timeInsta").value = (t.redes && t.redes.instagram) || "";
    document.getElementById("timeFace").value = (t.redes && t.redes.facebook) || "";
    document.getElementById("timeYoutube").value = (t.redes && t.redes.youtube) || "";
    document.getElementById("timeWhatsapp").value = (t.redes && t.redes.whatsapp) || "";
    document.getElementById("timeSite").value = (t.redes && t.redes.site) || "";

    _editandoTimeId = id;
    document.getElementById("btnSalvarTime").textContent = "Salvar Alteracoes";

    var form = document.getElementById("adminTimesForm");
    if (form) form.scrollIntoView({ behavior: "smooth", block: "center" });
}

function renderAdminClassificacao() {
    var container = document.getElementById("adminClassificacaoList");
    if (!container) return;
    var campeonatos = getCampeonatos();
    if (campeonatos.length === 0) { container.innerHTML = "<p style='color:#8892a4;font-size:0.85rem;'>Nenhum campeonato.</p>"; return; }
    container.innerHTML = "";
    campeonatos.forEach(function (camp) {
        var times = (camp.times || []).slice();
        times.sort(function (a, b) { return b.p - a.p || (b.gp - b.gc) - (a.gp - a.gc); });
        var resultados = (camp.resultados || []).slice();
        resultados.sort(function (a, b) { return (b.data || "").localeCompare(a.data || ""); });
        var html = '<div style="padding:14px;border:1px solid var(--cinza-200);border-radius:8px;margin-bottom:16px;">';
        html += '<div class="card-panel-header" style="margin-bottom:8px;"><h3>' + esc(camp.nome) + ' (' + esc(camp.ano) + ')</h3></div>';
        if (times.length > 0) {
            html += '<div class="table-responsive"><table class="standings-table"><thead><tr><th>#</th><th>Time</th><th>P</th><th>J</th><th>V</th><th>E</th><th>D</th><th>GP</th><th>GC</th><th>SG</th></tr></thead><tbody>';
            times.forEach(function (t, i) {
                var sg = t.gp - t.gc;
                html += '<tr><td>' + (i + 1) + '</td><td>' + esc(t.nome) + '</td><td><strong>' + t.p + '</strong></td><td>' + t.j + '</td><td>' + t.v + '</td><td>' + t.e + '</td><td>' + t.d + '</td><td>' + t.gp + '</td><td>' + t.gc + '</td><td>' + (sg > 0 ? "+" : "") + sg + '</td></tr>';
            });
            html += '</tbody></table></div>';
            html += '<div style="margin-top:8px;"><a href="#" onclick="navegar(\'campeonatos\', event)" style="font-size:0.82rem;color:var(--azul-medio);">Gerenciar times e resultados &rarr;</a></div>';
        } else {
            html += '<p style="color:#8892a4;font-size:0.85rem;">Nenhum time cadastrado. <a href="#" onclick="navegar(\'campeonatos\', event)" style="color:var(--azul-medio);">Gerenciar</a></p>';
        }
        html += '</div>';
        container.innerHTML += html;
    });
}

function renderAdminTimes() {
    var container = document.getElementById("adminTimesList");
    if (!container) return;
    var times = getData("times");
    if (times.length === 0) { container.innerHTML = "<p style='color:#8892a4;font-size:0.85rem;'>Nenhum time.</p>"; return; }

    container.innerHTML = "";
    times.forEach(function (t) {
        container.innerHTML +=
            '<div style="padding:8px 12px;border:1px solid var(--cinza-200);border-radius:6px;margin-bottom:6px;display:flex;justify-content:space-between;align-items:center;">' +
                '<span style="font-size:0.85rem;"><strong>' + esc(t.nome) + '</strong> - ' + esc(t.esporte) + '</span>' +
                '<div style="display:flex;gap:6px;">' +
                    '<button class="btn btn-sm" onclick="editarTime(\'' + t.id + '\')">Editar</button>' +
                    '<button class="btn btn-sm" onclick="deletarTime(\'' + t.id + '\')">Excluir</button>' +
                '</div>' +
            '</div>';
    });
}

function popularSelectTimes() {
    var select = document.getElementById("atletaTime");
    if (!select) return;
    var times = getData("times");
    select.innerHTML = '<option value="">Selecione um time</option>';
    times.forEach(function (t) {
        var opt = document.createElement("option");
        opt.value = t.nome;
        opt.textContent = t.nome + " (" + t.esporte + ")";
        select.appendChild(opt);
    });
}

// ===== OPINIAO / COLUNAS =====
function renderOpinioes() {
    var opinioes = getData("opinioes").sort(function (a, b) { return b.data.localeCompare(a.data); });
    var grid = document.getElementById("opiniaoGrid");
    if (!grid) return;
    grid.innerHTML = "";

    if (opinioes.length === 0) {
        grid.innerHTML = '<div class="empty-state"><div class="empty-state-icon">&#9997;</div><div class="empty-state-text">Nenhuma coluna publicada ainda.</div></div>';
        return;
    }

    opinioes.forEach(function (o) {
        var autorImg = o.autorImg
            ? '<img src="' + esc(o.autorImg) + '" alt="' + esc(o.autor) + '" class="opiniao-avatar" loading="lazy">'
            : '<div class="opiniao-avatar opiniao-avatar-placeholder">' + esc(o.autor.charAt(0).toUpperCase()) + '</div>';

        var adminBtns = isAdmin()
            ? '<div class="news-card-actions admin-only">' +
                '<button onclick="deletarOpiniao(\'' + o.id + '\')">Excluir</button>' +
              '</div>'
            : '';

        grid.innerHTML +=
            '<div class="opiniao-card" onclick="abrirOpiniao(\'' + o.id + '\')">' +
                '<div class="opiniao-header">' +
                    autorImg +
                    '<div class="opiniao-autor-info">' +
                        '<span class="opiniao-autor-nome">' + esc(o.autor) + '</span>' +
                        '<span class="opiniao-data">' + formatarData(o.data) + '</span>' +
                    '</div>' +
                '</div>' +
                '<h3 class="opiniao-titulo">' + esc(o.titulo) + '</h3>' +
                '<p class="opiniao-resumo">' + esc(stripHtml(o.corpo)).substring(0, 200) + '...</p>' +
                adminBtns +
            '</div>';
    });
}

function salvarOpiniao() {
    if (!requireAdmin()) return;
    var autor = document.getElementById("opiniaoAutor").value.trim();
    var autorImg = document.getElementById("opiniaoAutorImg").value.trim();
    var titulo = document.getElementById("opiniaoTitulo").value.trim();
    var corpo = sanitizeHtml(document.getElementById("opiniaoCorpo").innerHTML.trim());
    if (!autor || !titulo) return showToastAviso("Preencha autor e titulo.");

    var opinioes = getData("opinioes");
    opinioes.push({
        id: gerarId(),
        autor: autor,
        autorImg: autorImg,
        titulo: titulo,
        corpo: corpo,
        data: new Date().toISOString().split("T")[0]
    });
    setData("opinioes", opinioes);

    document.getElementById("opiniaoAutor").value = "";
    document.getElementById("opiniaoAutorImg").value = "";
    document.getElementById("opiniaoTitulo").value = "";
    document.getElementById("opiniaoCorpo").innerHTML = "";
    document.getElementById("adminOpiniao").style.display = "none";
    renderOpinioes();
    showToastSave("Coluna publicada!");
}

async function deletarOpiniao(id) {
    if (!requireAdmin()) return;
    if (!await showConfirm("Excluir esta coluna?")) return;
    var opinioes = getData("opinioes").filter(function (o) { return o.id !== id; });
    setData("opinioes", opinioes);
    renderOpinioes();
}

function abrirOpiniao(id) {
    var opinioes = getData("opinioes");
    var o = opinioes.find(function (x) { return x.id === id; });
    if (!o) return;

    var autorImg = o.autorImg
        ? '<img src="' + esc(o.autorImg) + '" alt="' + esc(o.autor) + '" class="opiniao-avatar">'
        : '<div class="opiniao-avatar opiniao-avatar-placeholder">' + esc(o.autor.charAt(0).toUpperCase()) + '</div>';

    var content = document.getElementById("noticiaModalContent");
    content.innerHTML =
        '<div class="opiniao-header" style="margin-bottom:16px;">' +
            autorImg +
            '<div class="opiniao-autor-info">' +
                '<span class="opiniao-autor-nome">' + esc(o.autor) + '</span>' +
                '<span class="opiniao-data">' + formatarData(o.data) + '</span>' +
            '</div>' +
        '</div>' +
        '<h2 class="news-modal-title">' + esc(o.titulo) + '</h2>' +
        '<div class="news-modal-text">' + sanitizeHtml(o.corpo) + '</div>';

    document.getElementById("noticiaModal").classList.add("active");
}

// ===== CAMPEONATOS (SISTEMA EDITORIAL COMPLETO) =====
var _campAtivo = null; // id do campeonato selecionado

function getCampeonatos() { return getData("campeonatos"); }

function criarCampeonato() {
    if (!requireAdmin()) return;
    var nome = document.getElementById("campNome").value.trim();
    var esporte = document.getElementById("campEsporte").value;
    var ano = document.getElementById("campAno").value.trim() || "2026";
    if (!nome) return showToastAviso("Preencha o nome do campeonato.");

    var lista = getCampeonatos();
    lista.push({ id: gerarId(), nome: nome, esporte: esporte, ano: ano, times: [], artilheiros: [], resultados: [] });
    saveData("campeonatos", lista);

    document.getElementById("campNome").value = "";
    document.getElementById("adminCampeonato").style.display = "none";
    renderCampeonatos();
    showToastSave("Campeonato criado!");
}

async function deletarCampeonato(id) {
    if (!requireAdmin()) return;
    if (!await showConfirm("Excluir este campeonato e TODOS os seus dados?")) return;
    if (!await showConfirm("Tem certeza? Isso apaga times, resultados e artilheiros.")) return;
    var lista = getCampeonatos().filter(function (c) { return c.id !== id; });
    setData("campeonatos", lista);
    _campAtivo = null;
    renderCampeonatos();
}

function renderCampeonatos() {
    var lista = getCampeonatos();
    var tabs = document.getElementById("campTabs");
    var conteudo = document.getElementById("campConteudo");
    if (!tabs || !conteudo) return;
    tabs.innerHTML = "";

    if (lista.length === 0) {
        conteudo.innerHTML = '<div class="empty-state"><div class="empty-state-icon">&#127942;</div><div class="empty-state-text">Nenhum campeonato criado.' + (isAdmin() ? ' Clique em "+ Criar Campeonato" acima.' : '') + '</div></div>';
        return;
    }

    // Se nao tem ativo, selecionar o primeiro
    if (!_campAtivo || !lista.find(function (c) { return c.id === _campAtivo; })) {
        _campAtivo = lista[0].id;
    }

    lista.forEach(function (c) {
        var esporte = ESPORTES.find(function (e) { return e.id === c.esporte; });
        var icon = esporte ? esporte.icon + " " : "";
        var active = c.id === _campAtivo ? " active" : "";
        tabs.innerHTML += '<button class="tab' + active + '" onclick="selecionarCampeonato(\'' + c.id + '\')">' + icon + esc(c.nome) + '</button>';
    });

    renderCampeonatoAtivo();
}

function selecionarCampeonato(id) {
    _campAtivo = id;
    document.querySelectorAll("#campTabs .tab").forEach(function (t) { t.classList.remove("active"); });
    // Ativar o tab correto
    var tabs = document.querySelectorAll("#campTabs .tab");
    var lista = getCampeonatos();
    lista.forEach(function (c, i) {
        if (c.id === id && tabs[i]) tabs[i].classList.add("active");
    });
    renderCampeonatoAtivo();
}

function getCampAtivo() {
    var lista = getCampeonatos();
    return lista.find(function (c) { return c.id === _campAtivo; }) || null;
}

function salvarCampAtivo(camp) {
    if (!requireAdmin()) return;
    var lista = getCampeonatos();
    for (var i = 0; i < lista.length; i++) {
        if (lista[i].id === camp.id) { lista[i] = camp; break; }
    }
    saveData("campeonatos", lista);
}

function renderCampeonatoAtivo() {
    var camp = getCampAtivo();
    var conteudo = document.getElementById("campConteudo");
    if (!conteudo || !camp) return;

    var esporte = ESPORTES.find(function (e) { return e.id === camp.esporte; });
    var esporteNome = esporte ? esporte.icon + " " + esporte.nome : camp.esporte;

    // Ordenar classificacao
    var times = (camp.times || []).slice();
    times.sort(function (a, b) { return b.p - a.p || (b.gp - b.gc) - (a.gp - a.gc); });

    // Ordenar artilheiros
    var artilheiros = (camp.artilheiros || []).slice();
    artilheiros.sort(function (a, b) { return b.gols - a.gols; });

    // Resultados
    var resultados = (camp.resultados || []).slice();
    resultados.sort(function (a, b) { return (b.data || "").localeCompare(a.data || ""); });

    var html = '';

    // HEADER DO CAMPEONATO
    html += '<div class="card-panel" style="margin-bottom:24px;">';
    html += '<div class="card-panel-header"><h3>' + esporteNome + ' - ' + esc(camp.nome) + '</h3><span class="badge">' + esc(camp.ano) + '</span></div>';
    if (isAdmin()) {
        html += '<button class="btn btn-danger" onclick="deletarCampeonato(\'' + camp.id + '\')" style="font-size:0.75rem;padding:4px 12px;">Excluir Campeonato</button>';
    }
    html += '</div>';

    // TABELA DE CLASSIFICACAO
    html += '<div class="card-panel" style="margin-bottom:24px;">';
    html += '<div class="card-panel-header"><h3>Classificacao</h3></div>';
    if (times.length === 0) {
        html += '<div class="empty-state"><div class="empty-state-icon">&#9917;</div><div class="empty-state-text">Nenhum time cadastrado.' + (isAdmin() ? ' Adicione times abaixo.' : '') + '</div></div>';
    } else {
        html += '<div class="table-responsive"><table class="standings-table"><thead><tr><th>#</th><th>Time</th><th>P</th><th>J</th><th>V</th><th>E</th><th>D</th><th>GP</th><th>GC</th><th>SG</th>';
        if (isAdmin()) html += '<th>Acoes</th>';
        html += '</tr></thead><tbody>';
        times.forEach(function (t, i) {
            var sg = t.gp - t.gc;
            html += '<tr><td>' + (i + 1) + '</td><td>' + esc(t.nome) + '</td><td><strong>' + t.p + '</strong></td><td>' + t.j + '</td><td>' + t.v + '</td><td>' + t.e + '</td><td>' + t.d + '</td><td>' + t.gp + '</td><td>' + t.gc + '</td><td>' + (sg > 0 ? "+" : "") + sg + '</td>';
            if (isAdmin()) {
                html += '<td><button onclick="editarTimeClassificacao(\'' + t.id + '\')" style="font-size:0.7rem;padding:2px 6px;border:1px solid #cbd5e1;border-radius:3px;background:#fff;cursor:pointer;">Editar</button> <button onclick="removerTime(\'' + t.id + '\')" style="font-size:0.7rem;padding:2px 6px;border:1px solid #fca5a5;border-radius:3px;background:#fff;color:#dc2626;cursor:pointer;">X</button></td>';
            }
            html += '</tr>';
        });
        html += '</tbody></table></div>';
    }
    // Admin: adicionar time
    if (isAdmin()) {
        html += '<div style="margin-top:16px;display:flex;gap:8px;flex-wrap:wrap;align-items:center;">';
        html += '<input type="text" id="novoTimeNome" placeholder="Nome do time" style="flex:1;min-width:200px;padding:8px 12px;border:1px solid #cbd5e1;border-radius:6px;font-size:0.85rem;">';
        html += '<button class="btn btn-secondary" onclick="adicionarTime()" style="padding:8px 16px;">+ Adicionar Time</button>';
        html += '<button class="btn btn-secondary" onclick="recalcularClassificacao()" style="padding:8px 16px;border-color:var(--dourado);color:var(--dourado);">Recalcular Classificacao</button>';
        html += '</div>';
    }
    html += '</div>';

    // ARTILHEIROS
    html += '<div class="card-panel" style="margin-bottom:24px;">';
    html += '<div class="card-panel-header"><h3>Artilheiros</h3></div>';
    if (artilheiros.length === 0) {
        html += '<div class="empty-state"><div class="empty-state-icon">&#127942;</div><div class="empty-state-text">Nenhum artilheiro.' + (isAdmin() ? ' Adicione abaixo.' : '') + '</div></div>';
    } else {
        artilheiros.forEach(function (a, i) {
            var rankClass = i === 0 ? "gold" : (i === 1 ? "silver" : (i === 2 ? "bronze" : ""));
            var initials = a.nome.split(" ").map(function (w) { return w[0]; }).join("").substr(0, 2);
            html += '<div class="scorer-row"><span class="scorer-rank ' + rankClass + '">' + (i + 1) + '</span><div class="scorer-avatar">' + initials + '</div><div class="scorer-info"><div class="scorer-name">' + esc(a.nome) + '</div><div class="scorer-team">' + esc(a.time) + '</div></div><div class="scorer-goals">' + a.gols + '</div>';
            if (isAdmin()) {
                html += '<div style="display:flex;gap:4px;margin-left:8px;"><button onclick="editarArtilheiro(\'' + a.id + '\')" style="font-size:0.7rem;padding:2px 6px;border:1px solid #cbd5e1;border-radius:3px;background:#fff;cursor:pointer;">Editar</button><button onclick="removerArtilheiro(\'' + a.id + '\')" style="font-size:0.7rem;padding:2px 6px;border:1px solid #fca5a5;border-radius:3px;background:#fff;color:#dc2626;cursor:pointer;">X</button></div>';
            }
            html += '</div>';
        });
    }
    // Admin: adicionar artilheiro
    if (isAdmin()) {
        html += '<div style="margin-top:16px;display:flex;gap:8px;flex-wrap:wrap;align-items:center;">';
        html += '<input type="text" id="novoArtNome" placeholder="Nome do jogador" style="flex:1;min-width:150px;padding:8px 12px;border:1px solid #cbd5e1;border-radius:6px;font-size:0.85rem;">';
        html += '<input type="text" id="novoArtTime" placeholder="Time" style="width:150px;padding:8px 12px;border:1px solid #cbd5e1;border-radius:6px;font-size:0.85rem;">';
        html += '<input type="number" id="novoArtGols" placeholder="Gols" min="0" style="width:80px;padding:8px 12px;border:1px solid #cbd5e1;border-radius:6px;font-size:0.85rem;">';
        html += '<button class="btn btn-secondary" onclick="adicionarArtilheiro()" style="padding:8px 16px;">+ Artilheiro</button>';
        html += '</div>';
    }
    html += '</div>';

    // RESULTADOS
    html += '<div class="card-panel" style="margin-bottom:24px;">';
    html += '<div class="card-panel-header"><h3>Resultados</h3></div>';
    if (resultados.length === 0) {
        html += '<div class="empty-state"><div class="empty-state-icon">&#128203;</div><div class="empty-state-text">Nenhum resultado.' + (isAdmin() ? ' Registre abaixo.' : '') + '</div></div>';
    } else {
        html += '<div class="results-list">';
        resultados.forEach(function (r) {
            html += '<div class="result-card"><div class="result-team">' + esc(r.timeCasa) + '</div><div style="text-align:center;"><div class="result-score">' + r.placarCasa + ' x ' + r.placarFora + '</div><div class="result-meta">' + formatarData(r.data) + ' - ' + esc(r.local || "") + '</div></div><div class="result-team away">' + esc(r.timeFora) + '</div>';
            if (isAdmin()) {
                html += '<div class="result-card-actions"><button onclick="deletarResultado(\'' + r.id + '\')" title="Excluir">X</button></div>';
            }
            html += '</div>';
        });
        html += '</div>';
    }
    // Admin: registrar resultado
    if (isAdmin()) {
        html += '<div style="margin-top:16px;padding:16px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;">';
        html += '<h4 style="margin-bottom:12px;font-size:0.9rem;color:#1e293b;">Registrar Resultado</h4>';
        html += '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">';
        html += '<input type="text" id="resTimeCasa" placeholder="Time casa" style="flex:1;min-width:120px;padding:8px 12px;border:1px solid #cbd5e1;border-radius:6px;font-size:0.85rem;">';
        html += '<input type="number" id="resPlacarCasa" placeholder="Gols" min="0" style="width:60px;padding:8px 12px;border:1px solid #cbd5e1;border-radius:6px;font-size:0.85rem;text-align:center;">';
        html += '<span style="font-weight:800;color:#94a3b8;">X</span>';
        html += '<input type="number" id="resPlacarFora" placeholder="Gols" min="0" style="width:60px;padding:8px 12px;border:1px solid #cbd5e1;border-radius:6px;font-size:0.85rem;text-align:center;">';
        html += '<input type="text" id="resTimeFora" placeholder="Time fora" style="flex:1;min-width:120px;padding:8px 12px;border:1px solid #cbd5e1;border-radius:6px;font-size:0.85rem;">';
        html += '</div>';
        html += '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px;">';
        html += '<input type="date" id="resData" style="padding:8px 12px;border:1px solid #cbd5e1;border-radius:6px;font-size:0.85rem;">';
        html += '<input type="text" id="resLocal" placeholder="Local" style="flex:1;padding:8px 12px;border:1px solid #cbd5e1;border-radius:6px;font-size:0.85rem;">';
        html += '<button class="btn btn-primary" onclick="salvarResultado()" style="padding:8px 16px;">Salvar</button>';
        html += '</div></div>';
    }
    html += '</div>';

    // GRAFICOS
    if (times.length > 0 || artilheiros.length > 0) {
        html += '<div class="card-panel" style="margin-bottom:24px;">';
        html += '<div class="card-panel-header"><h3>Graficos & Estatisticas</h3></div>';
        html += '<div class="camp-charts">';
        if (times.length > 0) html += '<div class="chart-box"><h4>Classificacao (pontos)</h4><canvas id="chartClassificacao"></canvas></div>';
        if (artilheiros.length > 1) html += '<div class="chart-box"><h4>Artilheiros (gols)</h4><canvas id="chartArtilheiros"></canvas></div>';
        if (times.length > 0) {
            html += '<div class="chart-box"><h4>Desempenho do lider</h4><canvas id="chartLider"></canvas></div>';
            html += '<div class="chart-box"><h4>Gols por time</h4><canvas id="chartGols"></canvas></div>';
        }
        html += '</div></div>';
    }

    conteudo.innerHTML = html;

    // Init charts apos renderizar o DOM
    destroyCharts();
    if (typeof Chart !== "undefined") {
        if (times.length > 0) renderGraficoClassificacao(times);
        if (artilheiros.length > 1) renderGraficoArtilheiros(artilheiros);
        if (times.length > 0) {
            renderGraficoLider(times[0]);
            renderGraficoGols(times);
        }
    }
}

var _chartInstances = [];

function destroyCharts() {
    _chartInstances.forEach(function (c) { c.destroy(); });
    _chartInstances = [];
}

function renderGraficoClassificacao(times) {
    var ctx = document.getElementById("chartClassificacao");
    if (!ctx) return;
    _chartInstances.push(new Chart(ctx, {
        type: "bar",
        data: {
            labels: times.map(function (t) { return t.nome.length > 12 ? t.nome.substr(0, 10) + "..." : t.nome; }),
            datasets: [{
                label: "Pontos",
                data: times.map(function (t) { return t.p; }),
                backgroundColor: times.map(function (_, i) { return i === 0 ? "#d4a017" : "#1a3f7a"; }),
                borderRadius: 4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: { y: { beginAtZero: true, ticks: { stepSize: 1 } } }
        }
    }));
}

function renderGraficoArtilheiros(artilheiros) {
    var ctx = document.getElementById("chartArtilheiros");
    if (!ctx) return;
    var top5 = artilheiros.slice(0, 10);
    _chartInstances.push(new Chart(ctx, {
        type: "bar",
        data: {
            labels: top5.map(function (a) { return a.nome.length > 14 ? a.nome.substr(0, 12) + "..." : a.nome; }),
            datasets: [{
                label: "Gols",
                data: top5.map(function (a) { return a.gols; }),
                backgroundColor: "#d97706",
                borderRadius: 4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: { y: { beginAtZero: true, ticks: { stepSize: 1 } } }
        }
    }));
}

function renderGraficoLider(lider) {
    var ctx = document.getElementById("chartLider");
    if (!ctx) return;
    _chartInstances.push(new Chart(ctx, {
        type: "doughnut",
        data: {
            labels: ["Vitorias", "Empates", "Derrotas"],
            datasets: [{
                data: [lider.v || 0, lider.e || 0, lider.d || 0],
                backgroundColor: ["#16a34a", "#d4a017", "#dc2626"]
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { position: "bottom" } }
        }
    }));
}

function renderGraficoGols(times) {
    var ctx = document.getElementById("chartGols");
    if (!ctx) return;
    var top8 = times.slice(0, 8);
    _chartInstances.push(new Chart(ctx, {
        type: "bar",
        data: {
            labels: top8.map(function (t) { return t.nome.length > 12 ? t.nome.substr(0, 10) + "..." : t.nome; }),
            datasets: [
                { label: "Gols Pro", data: top8.map(function (t) { return t.gp || 0; }), backgroundColor: "#16a34a", borderRadius: 4 },
                { label: "Gols Contra", data: top8.map(function (t) { return t.gc || 0; }), backgroundColor: "#dc2626", borderRadius: 4 }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { position: "bottom" } },
            scales: { y: { beginAtZero: true, ticks: { stepSize: 1 } } }
        }
    }));
}

// --- TIMES ---
function adicionarTime() {
    if (!requireAdmin()) return;
    var nome = document.getElementById("novoTimeNome").value.trim();
    if (!nome) return showToastAviso("Preencha o nome do time.");
    var camp = getCampAtivo();
    if (!camp) return;
    if (!camp.times) camp.times = [];
    camp.times.push({ id: gerarId(), nome: nome, p: 0, j: 0, v: 0, e: 0, d: 0, gp: 0, gc: 0 });
    salvarCampAtivo(camp);
    renderCampeonatoAtivo();
    renderHeroStats();
}

async function editarTimeClassificacao(timeId) {
    if (!requireAdmin()) return;
    var camp = getCampAtivo();
    if (!camp) return;
    var t = camp.times.find(function (x) { return x.id === timeId; });
    if (!t) return;
    var p = await showPrompt("Pontos (" + t.nome + "):", t.p); if (p === null) return;
    var j = await showPrompt("Jogos:", t.j); if (j === null) return;
    var v = await showPrompt("Vitorias:", t.v); if (v === null) return;
    var e = await showPrompt("Empates:", t.e); if (e === null) return;
    var d = await showPrompt("Derrotas:", t.d); if (d === null) return;
    var gp = await showPrompt("Gols Pro:", t.gp); if (gp === null) return;
    var gc = await showPrompt("Gols Contra:", t.gc); if (gc === null) return;
    t.p = parseInt(p) || 0; t.j = parseInt(j) || 0; t.v = parseInt(v) || 0;
    t.e = parseInt(e) || 0; t.d = parseInt(d) || 0; t.gp = parseInt(gp) || 0; t.gc = parseInt(gc) || 0;
    salvarCampAtivo(camp);
    renderCampeonatoAtivo();
}

async function removerTime(timeId) {
    if (!requireAdmin()) return;
    if (!await showConfirm("Remover este time?")) return;
    var camp = getCampAtivo();
    if (!camp) return;
    camp.times = camp.times.filter(function (t) { return t.id !== timeId; });
    salvarCampAtivo(camp);
    renderCampeonatoAtivo();
    renderHeroStats();
}

// --- ARTILHEIROS ---
function adicionarArtilheiro() {
    if (!requireAdmin()) return;
    var nome = document.getElementById("novoArtNome").value.trim();
    var time = document.getElementById("novoArtTime").value.trim();
    var gols = parseInt(document.getElementById("novoArtGols").value) || 0;
    if (!nome) return showToastAviso("Preencha o nome do jogador.");
    var camp = getCampAtivo();
    if (!camp) return;
    if (!camp.artilheiros) camp.artilheiros = [];
    camp.artilheiros.push({ id: gerarId(), nome: nome, time: time, gols: gols });
    salvarCampAtivo(camp);
    renderCampeonatoAtivo();
}

async function editarArtilheiro(artId) {
    if (!requireAdmin()) return;
    var camp = getCampAtivo();
    if (!camp) return;
    var a = camp.artilheiros.find(function (x) { return x.id === artId; });
    if (!a) return;
    var gols = await showPrompt("Gols de " + a.nome + ":", a.gols);
    if (gols === null) return;
    a.gols = parseInt(gols) || 0;
    salvarCampAtivo(camp);
    renderCampeonatoAtivo();
}

async function removerArtilheiro(artId) {
    if (!requireAdmin()) return;
    if (!await showConfirm("Remover este artilheiro?")) return;
    var camp = getCampAtivo();
    if (!camp) return;
    camp.artilheiros = camp.artilheiros.filter(function (a) { return a.id !== artId; });
    salvarCampAtivo(camp);
    renderCampeonatoAtivo();
}

// --- RESULTADOS ---
function atualizarClassificacaoDeResultados(camp) {
    if (!camp || !camp.times) return;
    camp.times.forEach(function (t) { t.p = 0; t.j = 0; t.v = 0; t.e = 0; t.d = 0; t.gp = 0; t.gc = 0; });
    (camp.resultados || []).forEach(function (r) {
        var casa = camp.times.find(function (t) { return t.nome.toLowerCase() === r.timeCasa.toLowerCase(); });
        var fora = camp.times.find(function (t) { return t.nome.toLowerCase() === r.timeFora.toLowerCase(); });
        if (!casa || !fora) return;
        casa.j++; fora.j++;
        casa.gp += r.placarCasa || 0; casa.gc += r.placarFora || 0;
        fora.gp += r.placarFora || 0; fora.gc += r.placarCasa || 0;
        if ((r.placarCasa || 0) > (r.placarFora || 0)) { casa.v++; casa.p += 3; fora.d++; }
        else if ((r.placarCasa || 0) < (r.placarFora || 0)) { casa.d++; fora.v++; fora.p += 3; }
        else { casa.e++; casa.p++; fora.e++; fora.p++; }
    });
}

function recalcularClassificacao() {
    if (!requireAdmin()) return;
    var camp = getCampAtivo();
    if (!camp) return;
    atualizarClassificacaoDeResultados(camp);
    salvarCampAtivo(camp);
    renderCampeonatoAtivo();
    renderHeroStats();
    showToastSave("Classificacao recalculada dos resultados!");
}

function salvarResultado() {
    if (!requireAdmin()) return;
    var timeCasa = document.getElementById("resTimeCasa").value.trim();
    var placarCasa = parseInt(document.getElementById("resPlacarCasa").value) || 0;
    var placarFora = parseInt(document.getElementById("resPlacarFora").value) || 0;
    var timeFora = document.getElementById("resTimeFora").value.trim();
    var data = document.getElementById("resData").value;
    var local = document.getElementById("resLocal").value.trim();
    if (!timeCasa || !timeFora) return showToastAviso("Preencha os dois times.");
    if (!data) return showToastAviso("Preencha a data.");
    var camp = getCampAtivo();
    if (!camp) return;
    if (!camp.resultados) camp.resultados = [];
    camp.resultados.push({ id: gerarId(), timeCasa: timeCasa, placarCasa: placarCasa, placarFora: placarFora, timeFora: timeFora, data: data, local: local });
    atualizarClassificacaoDeResultados(camp);
    salvarCampAtivo(camp);
    renderCampeonatoAtivo();
    renderHeroStats();
    showToastSave("Resultado salvo! Classificacao atualizada automaticamente.");
}

async function deletarResultado(resId) {
    if (!requireAdmin()) return;
    if (!await showConfirm("Excluir este resultado?")) return;
    var camp = getCampAtivo();
    if (!camp) return;
    camp.resultados = camp.resultados.filter(function (r) { return r.id !== resId; });
    atualizarClassificacaoDeResultados(camp);
    salvarCampAtivo(camp);
    renderCampeonatoAtivo();
    renderHeroStats();
}

// ===== CALENDARIO =====
var _calMes = new Date().getMonth();
var _calAno = new Date().getFullYear();

function renderCalendario() {
    renderCalendarGrid();
    renderCalendarGames();
    renderEventos();
}

function mesCalendario(delta) {
    _calMes += delta;
    if (_calMes > 11) { _calMes = 0; _calAno++; }
    if (_calMes < 0) { _calMes = 11; _calAno--; }
    renderCalendario();
}

function renderCalendarGrid() {
    var grid = document.getElementById("calendarGrid");
    var monthLabel = document.getElementById("calendarMonth");
    if (!grid || !monthLabel) return;

    monthLabel.textContent = MESES_FULL[_calMes] + " " + _calAno;

    var jogos = getData("jogos");
    var jogosDates = {};
    jogos.forEach(function (j) {
        if (j.data) jogosDates[j.data] = true;
    });

    var hoje = new Date();
    var hojeStr = hoje.getFullYear() + "-" + String(hoje.getMonth() + 1).padStart(2, "0") + "-" + String(hoje.getDate()).padStart(2, "0");

    var primeiro = new Date(_calAno, _calMes, 1);
    var ultimoDia = new Date(_calAno, _calMes + 1, 0).getDate();
    var startDay = primeiro.getDay();

    grid.innerHTML = "";

    // Cabeçalho
    DIAS_SEMANA.forEach(function (d) {
        grid.innerHTML += '<div class="calendar-header">' + d + '</div>';
    });

    // Dias vazios
    for (var i = 0; i < startDay; i++) {
        grid.innerHTML += '<div class="calendar-day empty"></div>';
    }

    // Dias do mes
    for (var d = 1; d <= ultimoDia; d++) {
        var dateStr = _calAno + "-" + String(_calMes + 1).padStart(2, "0") + "-" + String(d).padStart(2, "0");
        var classes = "calendar-day";
        if (dateStr === hojeStr) classes += " today";
        if (jogosDates[dateStr]) classes += " has-game";
        grid.innerHTML += '<div class="' + classes + '">' + d + '</div>';
    }
}

function renderCalendarGames() {
    var jogos = getData("jogos")
        .filter(function (j) {
            if (!j.data) return false;
            var d = new Date(j.data + "T12:00:00");
            return d.getMonth() === _calMes && d.getFullYear() === _calAno;
        })
        .sort(function (a, b) { return a.data.localeCompare(b.data); });

    var list = document.getElementById("calendarGamesList");
    if (!list) return;
    list.innerHTML = "";

    if (jogos.length === 0) {
        list.innerHTML = '<div class="empty-state"><div class="empty-state-icon">\uD83D\uDCC5</div><div class="empty-state-text">Nenhum jogo neste mes.</div></div>';
        return;
    }

    jogos.forEach(function (j) {
        var dc = formatarDataCurta(j.data);
        var teams = j.timeCasa;
        if (j.timeFora) teams += " x " + j.timeFora;
        var esporte = ESPORTES.find(function (e) { return e.id === j.esporte; });

        list.innerHTML +=
            '<div class="game-card">' +
                '<div class="game-date">' +
                    '<div class="game-date-day">' + dc.dia + '</div>' +
                    '<div class="game-date-month">' + dc.mes + '</div>' +
                '</div>' +
                '<div class="game-info">' +
                    '<div class="game-teams">' + esc(teams) + '</div>' +
                    '<div class="game-meta">' + (j.hora || "") + ' - ' + esc(j.local || "") + '</div>' +
                '</div>' +
                '<span class="game-sport-badge">' + (esporte ? esporte.icon + " " + esporte.nome : "") + '</span>' +
                '<div class="result-card-actions">' +
                    '<button onclick="deletarJogo(\'' + j.id + '\')" title="Excluir">X</button>' +
                '</div>' +
            '</div>';
    });
}

var _editandoJogoId = null;

function salvarJogo() {
    if (!requireAdmin()) return;
    var esporte = document.getElementById("jogoEsporte").value;
    var timeCasa = document.getElementById("jogoTimeCasa").value.trim();
    var timeFora = document.getElementById("jogoTimeFora").value.trim();
    var data = document.getElementById("jogoData").value;
    var hora = document.getElementById("jogoHora").value;
    var rodada = parseInt(document.getElementById("jogoRodada").value) || 0;
    var local = document.getElementById("jogoLocal").value.trim();

    if (!timeCasa) return showToastAviso("Preencha o time/evento.");
    if (!data) return showToastAviso("Preencha a data.");

    var editando = _editandoJogoId;
    var jogos = getData("jogos");
    if (editando) {
        var idx = -1;
        for (var i = 0; i < jogos.length; i++) { if (jogos[i].id === editando) { idx = i; break; } }
        if (idx === -1) { showToastErro("Jogo nao encontrado."); return; }
        jogos[idx] = { id: editando, esporte: esporte, timeCasa: timeCasa, timeFora: timeFora, data: data, hora: hora, rodada: rodada, local: local };
        setData("jogos", jogos);
        _editandoJogoId = null;
        document.getElementById("btnSalvarJogo").textContent = "Agendar";
        document.getElementById("adminJogoTitle").textContent = "Novo Jogo";
        document.getElementById("btnCancelarJogo").style.display = "none";
    } else {
        jogos.push({ id: gerarId(), esporte: esporte, timeCasa: timeCasa, timeFora: timeFora, data: data, hora: hora, rodada: rodada, local: local });
        setData("jogos", jogos);
    }

    document.getElementById("jogoTimeCasa").value = "";
    document.getElementById("jogoTimeFora").value = "";
    document.getElementById("jogoData").value = "";
    document.getElementById("jogoHora").value = "";
    document.getElementById("jogoRodada").value = "";
    document.getElementById("jogoLocal").value = "";
    document.getElementById("adminJogo").style.display = "none";

    renderCalendario();
    renderTicker();
    renderInicio();
    renderAdminJogos();
    showToastSave(editando ? "Jogo atualizado!" : "Jogo agendado!");
}

function editarJogo(id) {
    if (!requireAdmin()) return;
    var jogos = getData("jogos");
    var j = jogos.find(function (x) { return x.id === id; });
    if (!j) return;
    _editandoJogoId = id;
    document.getElementById("jogoEsporte").value = j.esporte || "futebol";
    document.getElementById("jogoTimeCasa").value = j.timeCasa || "";
    document.getElementById("jogoTimeFora").value = j.timeFora || "";
    document.getElementById("jogoData").value = j.data || "";
    document.getElementById("jogoHora").value = j.hora || "";
    document.getElementById("jogoRodada").value = j.rodada || "";
    document.getElementById("jogoLocal").value = j.local || "";
    document.getElementById("btnSalvarJogo").textContent = "Salvar Alteracoes";
    document.getElementById("adminJogoTitle").textContent = "Editar Jogo";
    document.getElementById("btnCancelarJogo").style.display = "";
    document.getElementById("adminJogo").style.display = "";
    var form = document.getElementById("adminJogo");
    if (form) form.scrollIntoView({ behavior: "smooth", block: "center" });
}

function cancelarEdicaoJogo() {
    _editandoJogoId = null;
    document.getElementById("jogoTimeCasa").value = "";
    document.getElementById("jogoTimeFora").value = "";
    document.getElementById("jogoData").value = "";
    document.getElementById("jogoHora").value = "";
    document.getElementById("jogoRodada").value = "";
    document.getElementById("jogoLocal").value = "";
    document.getElementById("btnSalvarJogo").textContent = "Agendar";
    document.getElementById("adminJogoTitle").textContent = "Novo Jogo";
    document.getElementById("btnCancelarJogo").style.display = "none";
}

async function deletarJogo(id) {
    if (!requireAdmin()) return;
    if (!await showConfirm("Excluir este jogo?")) return;
    var jogos = getData("jogos").filter(function (j) { return j.id !== id; });
    setData("jogos", jogos);
    if (_editandoJogoId === id) cancelarEdicaoJogo();
    renderCalendario();
    renderInicio();
    renderTicker();
    renderAdminJogos();
}

var _filtroAdminJogos = "todos";

function filtrarAdminJogos(filtro, btn) {
    _filtroAdminJogos = filtro;
    if (btn) {
        document.querySelectorAll("#adminJogosList").previousElementSibling.querySelectorAll(".btn").forEach(function (b) { b.style.background = "var(--cinza-200)"; b.style.color = "var(--cinza-600)"; });
        btn.style.background = "var(--azul-medio)";
        btn.style.color = "#fff";
    }
    renderAdminJogos();
}

function renderAdminJogos() {
    var container = document.getElementById("adminJogosList");
    if (!container) return;
    var hoje = new Date().toISOString().split("T")[0];
    var jogos = getData("jogos").sort(function (a, b) { return a.data.localeCompare(b.data) || (a.hora || "").localeCompare(b.hora || ""); });
    if (_filtroAdminJogos === "futuros") jogos = jogos.filter(function (j) { return j.data >= hoje; });
    else if (_filtroAdminJogos === "passados") jogos = jogos.filter(function (j) { return j.data < hoje; });
    if (jogos.length === 0) { container.innerHTML = "<p style='color:#8892a4;font-size:0.85rem;'>Nenhum jogo encontrado.</p>"; return; }
    container.innerHTML = "";
    jogos.forEach(function (j) {
        var esporte = ESPORTES.find(function (e) { return e.id === j.esporte; });
        var teams = esc(j.timeCasa) + (j.timeFora ? " x " + esc(j.timeFora) : "");
        var rodadaTxt = j.rodada ? "Rodada " + j.rodada + " &middot; " : "";
        container.innerHTML +=
            '<div style="padding:10px 14px;border:1px solid var(--cinza-200);border-radius:8px;margin-bottom:8px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;">' +
                '<div style="display:flex;align-items:center;gap:10px;">' +
                    '<div style="text-align:center;min-width:40px;"><div style="font-weight:900;font-size:1.1rem;color:var(--azul-escuro);line-height:1.1;">' + new Date(j.data + "T12:00:00").getDate() + '</div><div style="font-size:0.65rem;color:var(--cinza-400);text-transform:uppercase;">' + MESES_ABR[new Date(j.data + "T12:00:00").getMonth()] + '</div></div>' +
                    '<div><div style="font-weight:700;font-size:0.9rem;">' + teams + '</div><div style="font-size:0.75rem;color:var(--cinza-500);">' + rodadaTxt + (j.hora || "") + (j.hora && j.local ? " - " : "") + esc(j.local || "") + '</div></div>' +
                '</div>' +
                '<div style="display:flex;gap:6px;">' +
                    (esporte ? '<span style="font-size:0.7rem;background:var(--cinza-100);padding:2px 8px;border-radius:4px;">' + esporte.icon + ' ' + esc(esporte.nome) + '</span>' : '') +
                    '<button class="btn btn-sm" onclick="editarJogo(\'' + j.id + '\')">Editar</button>' +
                    '<button class="btn btn-sm" style="background:#c41e3a;color:#fff;border:1px solid #c41e3a;" onclick="deletarJogo(\'' + j.id + '\')">X</button>' +
                '</div>' +
            '</div>';
    });
}

// ===== EVENTOS ESPORTIVOS =====
var TIPOS_EVENTO = {
    "corrida": "Corrida de Rua",
    "torneio": "Torneio",
    "premiacao": "Premiacao",
    "peneira": "Peneira",
    "inscricao": "Inscricoes",
    "outro": "Evento"
};

function renderEventos() {
    var eventos = getData("eventos").sort(function (a, b) { return a.data.localeCompare(b.data); });
    var hoje = new Date().toISOString().split("T")[0];
    var futuros = eventos.filter(function (e) { return e.data >= hoje; });

    var list = document.getElementById("eventsList");
    if (!list) return;
    list.innerHTML = "";

    if (futuros.length === 0) {
        list.innerHTML = '<div class="empty-state"><div class="empty-state-icon">&#127941;</div><div class="empty-state-text">Nenhum evento agendado.</div></div>';
        return;
    }

    futuros.forEach(function (ev) {
        var dt = formatarDataCurta(ev.data);
        var tipo = TIPOS_EVENTO[ev.tipo] || ev.tipo;
        var adminBtn = isAdmin()
            ? '<button class="btn btn-sm" style="margin-left:auto;font-size:0.7rem;" onclick="deletarEvento(\'' + ev.id + '\')">Excluir</button>'
            : '';

        list.innerHTML +=
            '<div class="game-card">' +
                '<div class="game-date-badge"><span class="game-day">' + dt.dia + '</span><span class="game-month">' + dt.mes + '</span></div>' +
                '<div class="game-info">' +
                    '<div class="game-teams">' + esc(ev.nome) + '</div>' +
                    '<div class="game-meta">' + (ev.hora || "") + ' - ' + esc(ev.local || "") + '</div>' +
                    (ev.descricao ? '<div class="game-meta" style="margin-top:4px;font-style:italic;">' + esc(ev.descricao).substring(0, 100) + '</div>' : '') +
                '</div>' +
                '<span class="game-sport-badge" style="font-size:0.7rem;">' + esc(tipo) + '</span>' +
                adminBtn +
            '</div>';
    });
}

function salvarEvento() {
    if (!requireAdmin()) return;
    var nome = document.getElementById("eventoNome").value.trim();
    var descricao = document.getElementById("eventoDescricao").value.trim();
    var tipo = document.getElementById("eventoTipo").value;
    var data = document.getElementById("eventoData").value;
    var hora = document.getElementById("eventoHora").value;
    var local = document.getElementById("eventoLocal").value.trim();
    if (!nome || !data) return showToastAviso("Preencha nome e data do evento.");

    var eventos = getData("eventos");
    eventos.push({
        id: gerarId(),
        nome: nome,
        descricao: descricao,
        tipo: tipo,
        data: data,
        hora: hora,
        local: local
    });
    setData("eventos", eventos);

    document.getElementById("eventoNome").value = "";
    document.getElementById("eventoDescricao").value = "";
    document.getElementById("eventoData").value = "";
    document.getElementById("eventoHora").value = "";
    document.getElementById("eventoLocal").value = "";
    document.getElementById("adminEvento").style.display = "none";
    renderCalendario();
    showToastSave("Evento criado!");
}

async function deletarEvento(id) {
    if (!requireAdmin()) return;
    if (!await showConfirm("Excluir este evento?")) return;
    var eventos = getData("eventos").filter(function (e) { return e.id !== id; });
    setData("eventos", eventos);
    renderCalendario();
}

// ===== ATLETAS =====
function renderAtletas() {
    renderTimes();
    var atletas = getData("atletas");
    var grid = document.getElementById("athletesGrid");
    if (!grid) return;
    grid.innerHTML = "";

    if (atletas.length === 0) {
        grid.innerHTML = '<div class="empty-state"><div class="empty-state-icon">\uD83C\uDFC5</div><div class="empty-state-text">Nenhum atleta cadastrado.</div></div>';
        return;
    }

    atletas.forEach(function (a) {
        var esporte = ESPORTES.find(function (e) { return e.id === a.esporte; });
        var imgHtml = a.imagem
            ? '<img src="' + esc(a.imagem) + '" alt="' + esc(a.nome) + '" loading="lazy">'
            : '\uD83C\uDFC3';

        grid.innerHTML +=
            '<div class="athlete-card" onclick="abrirLinktree(\'' + a.id + '\',\'atleta\')" style="cursor:pointer;">' +
                '<div class="athlete-card-img">' + imgHtml +
                    '<span class="athlete-card-sport">' + (esporte ? esporte.icon + " " + esporte.nome : esc(a.esporte)) + '</span>' +
                '</div>' +
                '<div class="athlete-card-body">' +
                    '<div class="athlete-card-name">' + esc(a.nome) + '</div>' +
                    '<div class="athlete-card-detail">' + esc(a.time) + ' - ' + esc(a.posicao) + '</div>' +
                    '<div class="athlete-card-bio">' + esc(a.bio) + '</div>' +
                    renderRedesBadge(a.redes) +
                    (isAdmin() ? '<div class="athlete-card-actions">' +
                        '<button onclick="event.stopPropagation();editarAtleta(\'' + a.id + '\')">Editar</button>' +
                        '<button onclick="event.stopPropagation();deletarAtleta(\'' + a.id + '\')">Excluir</button>' +
                    '</div>' : '') +
                '</div>' +
            '</div>';
    });
}

function salvarAtleta() {
    if (!requireAdmin()) return;
    var nome = document.getElementById("atletaNome").value.trim();
    var esporte = document.getElementById("atletaEsporte").value;
    var time = document.getElementById("atletaTime").value.trim();
    var posicao = document.getElementById("atletaPosicao").value.trim();
    var img = document.getElementById("atletaImg").value.trim();
    var bio = document.getElementById("atletaBio").value.trim();

    if (!nome) return showToastAviso("Preencha o nome.");

    var atletas = getData("atletas");
    atletas.push({
        id: gerarId(), nome: nome, esporte: esporte, time: time, posicao: posicao, imagem: img, bio: bio,
        redes: {
            instagram: document.getElementById("atletaInsta").value.trim(),
            facebook: document.getElementById("atletaFace").value.trim(),
            youtube: document.getElementById("atletaYoutube").value.trim(),
            whatsapp: document.getElementById("atletaWhatsapp").value.trim(),
            site: document.getElementById("atletaSite").value.trim()
        }
    });
    setData("atletas", atletas);

    document.getElementById("atletaNome").value = "";
    document.getElementById("atletaTime").value = "";
    document.getElementById("atletaPosicao").value = "";
    document.getElementById("atletaImg").value = "";
    document.getElementById("atletaBio").value = "";
    ["atletaInsta","atletaFace","atletaYoutube","atletaWhatsapp","atletaSite"].forEach(function (id) { document.getElementById(id).value = ""; });
    document.getElementById("adminAtleta").style.display = "none";

    renderAtletas();
    showToastSave("Atleta salvo!");
}

async function editarAtleta(id) {
    if (!requireAdmin()) return;
    var atletas = getData("atletas");
    var a = atletas.find(function (x) { return x.id === id; });
    if (!a) return;

    var novoNome = await showPrompt("Nome:", a.nome);
    if (novoNome === null) return;
    var novaBio = await showPrompt("Bio:", a.bio);
    if (novaBio === null) return;

    a.nome = novoNome;
    a.bio = novaBio;
    setData("atletas", atletas);
    renderAtletas();
}

async function deletarAtleta(id) {
    if (!requireAdmin()) return;
    if (!await showConfirm("Excluir este atleta?")) return;
    var atletas = getData("atletas").filter(function (a) { return a.id !== id; });
    setData("atletas", atletas);
    renderAtletas();
}

// ===== GALERIA =====
var _filtroGaleria = "todas";

function renderGaleria() {
    if (_galView === "albuns") { renderAlbuns(); return; }
    var fotos = getData("galeria").sort(function (a, b) { return (b.data || "").localeCompare(a.data || ""); });
    if (_filtroGaleria !== "todas") {
        fotos = fotos.filter(function (f) { return f.categoria === _filtroGaleria; });
    }

    var grid = document.getElementById("galleryGrid");
    if (!grid) return;
    grid.innerHTML = "";

    if (fotos.length === 0) {
        grid.innerHTML = '<div class="empty-state"><div class="empty-state-icon">\uD83D\uDCF7</div><div class="empty-state-text">Nenhuma foto na galeria. Adicione fotos dos jogos!</div></div>';
        return;
    }

    fotos.forEach(function (f) {
        var adminActions = isAdmin()
            ? '<div class="gallery-item-actions">' +
                '<button onclick="event.stopPropagation();deletarFoto(\'' + f.id + '\')" title="Excluir">X</button>' +
            '</div>'
            : '';

        grid.innerHTML +=
            '<div class="gallery-item" onclick="abrirLightbox(\'' + esc(f.url) + '\', \'' + esc(f.legenda) + '\')">' +
                '<img src="' + esc(f.url) + '" alt="' + esc(f.legenda) + '" loading="lazy">' +
                '<div class="gallery-item-overlay">' +
                    '<div class="gallery-item-caption">' + esc(f.legenda) + '</div>' +
                    '<div class="gallery-item-date">' + formatarData(f.data) + '</div>' +
                '</div>' +
                adminActions +
            '</div>';
    });
}

function filtrarGaleria(cat, btn) {
    _filtroGaleria = cat;
    document.querySelectorAll("#galeriaFotosView .chip").forEach(function (c) { c.classList.remove("active"); });
    if (btn) btn.classList.add("active");
    renderGaleria();
}

function salvarFoto() {
    if (!requireAdmin()) return;
    var url = document.getElementById("fotoUrl").value.trim();
    var legenda = document.getElementById("fotoLegenda").value.trim();
    var cat = document.getElementById("fotoCategoria").value;
    var data = document.getElementById("fotoData").value;

    if (!url) return showToastAviso("Preencha a URL da imagem.");

    var fotos = getData("galeria");
    fotos.push({ id: gerarId(), url: url, legenda: legenda, categoria: cat, data: data || new Date().toISOString().split("T")[0] });
    setData("galeria", fotos);

    document.getElementById("fotoUrl").value = "";
    document.getElementById("fotoLegenda").value = "";
    document.getElementById("fotoData").value = "";
    document.getElementById("adminFoto").style.display = "none";

    renderGaleria();
    showToastSave("Foto adicionada!");
}

async function deletarFoto(id) {
    if (!requireAdmin()) return;
    if (!await showConfirm("Excluir esta foto?")) return;
    var fotos = getData("galeria").filter(function (f) { return f.id !== id; });
    setData("galeria", fotos);
    renderGaleria();
}

// ===== GALERIA - ALBUNS / EVENTOS =====
var _galView = "fotos";
var _albumAberto = null;

function alternarGaleriaView(modo) {
    _galView = modo;
    document.getElementById("galToggleFotos").style.background = modo === "fotos" ? "var(--azul-medio)" : "var(--cinza-200)";
    document.getElementById("galToggleFotos").style.color = modo === "fotos" ? "#fff" : "var(--cinza-600)";
    document.getElementById("galToggleAlbuns").style.background = modo === "albuns" ? "var(--azul-medio)" : "var(--cinza-200)";
    document.getElementById("galToggleAlbuns").style.color = modo === "albuns" ? "#fff" : "var(--cinza-600)";
    document.getElementById("galeriaFotosView").style.display = modo === "fotos" ? "" : "none";
    document.getElementById("galeriaAlbunsView").style.display = modo === "albuns" ? "" : "none";
    if (modo === "albuns") renderAlbuns();
    else renderGaleria();
}

function renderAlbuns() {
    var albuns = getData("galeria_eventos").sort(function (a, b) { return (b.data || "").localeCompare(a.data || ""); });
    if (_filtroGaleria !== "todas") {
        albuns = albuns.filter(function (a) { return a.categoria === _filtroGaleria; });
    }
    var grid = document.getElementById("albumGrid");
    var container = document.getElementById("albumFotosContainer");
    if (!grid) return;
    grid.style.display = "";
    if (container) container.style.display = "none";
    grid.innerHTML = "";
    if (albuns.length === 0) {
        grid.innerHTML = '<div class="empty-state" style="grid-column:1/-1;"><div class="empty-state-icon">&#128247;</div><div class="empty-state-text">Nenhum album criado.</div></div>';
        return;
    }
    albuns.forEach(function (a) {
        var total = (a.fotos || []).length;
        var capa = a.capa || (total > 0 ? a.fotos[0].url : "");
        var adminActions = isAdmin()
            ? '<div class="gallery-item-actions">' +
                '<button onclick="event.stopPropagation();deletarAlbum(\'' + a.id + '\')" title="Excluir album">X</button>' +
              '</div>'
            : "";
        grid.innerHTML +=
            '<div class="gallery-item" onclick="abrirAlbum(\'' + a.id + '\')">' +
                (capa ? '<img src="' + esc(capa) + '" alt="' + esc(a.titulo) + '" loading="lazy">' : '<div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;background:var(--cinza-100);color:var(--cinza-400);font-size:2rem;">&#128247;</div>') +
                '<div class="gallery-item-overlay">' +
                    '<div class="gallery-item-caption">' + esc(a.titulo) + '</div>' +
                    '<div class="gallery-item-date">' + total + ' foto' + (total !== 1 ? "s" : "") + " &middot; " + formatarData(a.data) + '</div>' +
                '</div>' +
                adminActions +
            '</div>';
    });
}

function abrirAlbum(id) {
    _albumAberto = id;
    var albuns = getData("galeria_eventos");
    var album = albuns.find(function (a) { return a.id === id; });
    if (!album) return;
    var grid = document.getElementById("albumGrid");
    var container = document.getElementById("albumFotosContainer");
    var fotosGrid = document.getElementById("albumFotosGrid");
    if (!grid || !container || !fotosGrid) return;
    grid.style.display = "none";
    container.style.display = "";
    fotosGrid.innerHTML = "";
    var fotos = album.fotos || [];
    if (fotos.length === 0) {
        fotosGrid.innerHTML = '<div class="empty-state" style="grid-column:1/-1;"><div class="empty-state-icon">&#128247;</div><div class="empty-state-text">Nenhuma foto neste album.</div></div>';
        return;
    }
    fotos.forEach(function (f, i) {
        var adminActions = isAdmin()
            ? '<div class="gallery-item-actions">' +
                '<button onclick="event.stopPropagation();deletarFotoAlbum(\'' + album.id + '\',' + i + ')" title="Excluir foto">X</button>' +
              '</div>'
            : "";
        fotosGrid.innerHTML +=
            '<div class="gallery-item" onclick="abrirLightbox(\'' + esc(f.url) + '\', \'' + esc(f.legenda || album.titulo) + '\')">' +
                '<img src="' + esc(f.url) + '" alt="' + esc(f.legenda || "") + '" loading="lazy">' +
                (f.legenda ? '<div class="gallery-item-overlay"><div class="gallery-item-caption">' + esc(f.legenda) + '</div></div>' : "") +
                adminActions +
            '</div>';
    });
}

function voltarAlbuns() {
    _albumAberto = null;
    var grid = document.getElementById("albumGrid");
    var container = document.getElementById("albumFotosContainer");
    if (grid) grid.style.display = "";
    if (container) container.style.display = "none";
}

function criarAlbum() {
    if (!requireAdmin()) return;
    var titulo = document.getElementById("albumTitulo").value.trim();
    var descricao = document.getElementById("albumDescricao").value.trim();
    var capa = document.getElementById("albumCapa").value.trim();
    var categoria = document.getElementById("albumCategoria").value;
    var data = document.getElementById("albumData").value;
    if (!titulo) return showToastAviso("Preencha o titulo do album.");
    var albuns = getData("galeria_eventos");
    albuns.push({
        id: gerarId(),
        titulo: titulo,
        descricao: descricao,
        capa: capa,
        categoria: categoria,
        data: data || new Date().toISOString().split("T")[0],
        fotos: []
    });
    setData("galeria_eventos", albuns);
    document.getElementById("albumTitulo").value = "";
    document.getElementById("albumDescricao").value = "";
    document.getElementById("albumCapa").value = "";
    document.getElementById("adminAlbum").style.display = "none";
    renderAlbuns();
    renderAdminAlbuns();
    showToastSave("Album criado! Adicione fotos clicando em Gerenciar.");
}

function renderAdminAlbuns() {
    var container = document.getElementById("adminAlbunsList");
    if (!container) return;
    var albuns = getData("galeria_eventos").sort(function (a, b) { return (b.data || "").localeCompare(a.data || ""); });
    if (albuns.length === 0) { container.innerHTML = "<p style='color:#8892a4;font-size:0.85rem;'>Nenhum album criado.</p>"; return; }
    container.innerHTML = "";
    albuns.forEach(function (a) {
        var total = (a.fotos || []).length;
        var html = '<div style="padding:14px;border:1px solid var(--cinza-200);border-radius:8px;margin-bottom:12px;">';
        html += '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">';
        html += '<div><strong>' + esc(a.titulo) + '</strong> <span style="color:#8892a4;font-size:0.8rem;">(' + total + ' foto' + (total !== 1 ? "s" : "") + ')</span></div>';
        html += '<div style="display:flex;gap:6px;">';
        html += '<button class="btn btn-sm" onclick="toggleAdmin(\'adminFotosAlbum_' + a.id + '\')">+ Fotos</button>';
        html += '<button class="btn btn-sm" style="background:#c41e3a;color:#fff;border:1px solid #c41e3a;" onclick="deletarAlbum(\'' + a.id + '\')">Excluir</button>';
        html += '</div></div>';
        html += '<div class="admin-form" id="adminFotosAlbum_' + a.id + '" style="display:none;">';
        html += '<h4 style="margin-bottom:8px;">Adicionar Fotos ao Album</h4>';
        html += '<input type="text" id="albumFotoUrl_' + a.id + '" placeholder="URL da foto" data-upload-target="albumFotoUrl_' + a.id + '">';
        html += '<input type="text" id="albumFotoLegenda_' + a.id + '" placeholder="Legenda (opcional)">';
        html += '<button class="btn btn-primary" onclick="adicionarFotoAlbum(\'' + a.id + '\')">Adicionar Foto</button>';
        html += '<div id="adminFotosPreview_' + a.id + '" style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px;">';
        (a.fotos || []).forEach(function (f, i) {
            html += '<div style="position:relative;width:60px;height:60px;"><img src="' + esc(f.url) + '" style="width:100%;height:100%;object-fit:cover;border-radius:4px;"><button onclick="deletarFotoAlbum(\'' + a.id + '\',' + i + ')" style="position:absolute;top:-4px;right:-4px;width:18px;height:18px;border-radius:50%;border:none;background:#c41e3a;color:#fff;font-size:0.6rem;cursor:pointer;">X</button></div>';
        });
        html += '</div></div>';
        html += '</div>';
        container.innerHTML += html;
    });
    if (typeof CloudUpload !== "undefined" && CloudUpload.init) {
        setTimeout(function () { CloudUpload.init(); }, 50);
    }
}

function adicionarFotoAlbum(albumId) {
    if (!requireAdmin()) return;
    var url = document.getElementById("albumFotoUrl_" + albumId).value.trim();
    var legenda = document.getElementById("albumFotoLegenda_" + albumId).value.trim();
    if (!url) return showToastAviso("Preencha a URL da foto.");
    var albuns = getData("galeria_eventos");
    var album = albuns.find(function (a) { return a.id === albumId; });
    if (!album) return;
    if (!album.fotos) album.fotos = [];
    album.fotos.push({ url: url, legenda: legenda });
    if (!album.capa) album.capa = url;
    setData("galeria_eventos", albuns);
    document.getElementById("albumFotoUrl_" + albumId).value = "";
    document.getElementById("albumFotoLegenda_" + albumId).value = "";
    renderAdminAlbuns();
    if (_albumAberto === albumId) abrirAlbum(albumId);
    showToastSave("Foto adicionada ao album!");
}

async function deletarAlbum(id) {
    if (!requireAdmin()) return;
    if (!await showConfirm("Excluir este album e todas as suas fotos?")) return;
    var albuns = getData("galeria_eventos").filter(function (a) { return a.id !== id; });
    setData("galeria_eventos", albuns);
    renderAdminAlbuns();
    if (_albumAberto === id) voltarAlbuns();
    else renderAlbuns();
}

async function deletarFotoAlbum(albumId, fotoIdx) {
    if (!requireAdmin()) return;
    if (!await showConfirm("Excluir esta foto do album?")) return;
    var albuns = getData("galeria_eventos");
    var album = albuns.find(function (a) { return a.id === albumId; });
    if (!album) return;
    album.fotos.splice(fotoIdx, 1);
    if (album.fotos.length > 0) album.capa = album.fotos[0].url;
    else album.capa = "";
    setData("galeria_eventos", albuns);
    renderAdminAlbuns();
    if (_albumAberto === albumId) abrirAlbum(albumId);
}

// ===== VIDEOS =====
var _filtroVideo = "todos";

function filtrarVideos(cat, btn) {
    _filtroVideo = cat;
    document.querySelectorAll("#secao-videos .chip").forEach(function (c) { c.classList.remove("active"); });
    if (btn) btn.classList.add("active");
    renderVideos();
}

function extrairYouTubeId(url) {
    var m = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([a-zA-Z0-9_-]{11})/);
    return m ? m[1] : null;
}

function renderVideos() {
    var videos = getData("videos").sort(function (a, b) { return (b.data || "").localeCompare(a.data || ""); });
    if (_filtroVideo !== "todos") {
        videos = videos.filter(function (v) { return v.categoria === _filtroVideo; });
    }

    var grid = document.getElementById("videosGrid");
    if (!grid) return;
    grid.innerHTML = "";

    if (videos.length === 0) {
        grid.innerHTML = '<div class="empty-state"><div class="empty-state-icon">&#127909;</div><div class="empty-state-text">Nenhum video cadastrado.' + (isAdmin() ? ' Clique em "+ Adicionar Video" acima.' : '') + '</div></div>';
        return;
    }

    videos.forEach(function (v) {
        var videoId = extrairYouTubeId(v.url);
        if (!videoId) return;
        grid.innerHTML +=
            '<div class="video-card" style="position:relative;">' +
                '<div class="video-card-embed">' +
                    '<iframe src="https://www.youtube.com/embed/' + esc(videoId) + '" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen loading="lazy"></iframe>' +
                '</div>' +
                '<div class="video-card-info">' +
                    '<span class="video-card-title">' + esc(v.titulo || "") + '</span>' +
                    '<span class="video-card-meta">' + formatarData(v.data) + '</span>' +
                '</div>' +
                '<div class="video-card-actions">' +
                    '<button onclick="deletarVideo(\'' + v.id + '\')" title="Excluir">X</button>' +
                '</div>' +
            '</div>';
    });
}

function salvarVideo() {
    if (!requireAdmin()) return;
    var url = document.getElementById("videoUrl").value.trim();
    var titulo = document.getElementById("videoTitulo").value.trim();
    var cat = document.getElementById("videoCategoria").value;
    var data = document.getElementById("videoData").value;

    if (!url) return showToastAviso("Cole o link do video do YouTube.");
    if (!extrairYouTubeId(url)) return showToastAviso("Link do YouTube invalido. Use o formato: https://www.youtube.com/watch?v=...");

    var videos = getData("videos");
    videos.push({ id: gerarId(), url: url, titulo: titulo, categoria: cat, data: data || new Date().toISOString().split("T")[0] });
    setData("videos", videos);

    document.getElementById("videoUrl").value = "";
    document.getElementById("videoTitulo").value = "";
    document.getElementById("videoData").value = "";
    document.getElementById("adminVideo").style.display = "none";

    renderVideos();
    showToastSave("Video adicionado!");
}

async function deletarVideo(id) {
    if (!requireAdmin()) return;
    if (!await showConfirm("Excluir este video?")) return;
    var videos = getData("videos").filter(function (v) { return v.id !== id; });
    setData("videos", videos);
    renderVideos();
}

// ===== PODCAST / SPOTIFY =====
var _filtroEpisodio = "todos";

function filtrarEpisodios(cat, btn) {
    _filtroEpisodio = cat;
    document.querySelectorAll("#secao-podcast .chip").forEach(function (c) { c.classList.remove("active"); });
    if (btn) btn.classList.add("active");
    renderEpisodios();
}

function extrairSpotifyId(url) {
    var m = url.match(/open\.spotify\.com\/(?:episode|embed\/episode)\/([a-zA-Z0-9]{22})/);
    return m ? m[1] : null;
}

function renderEpisodios() {
    var episodios = getData("episodios").sort(function (a, b) { return (b.data || "").localeCompare(a.data || ""); });
    if (_filtroEpisodio !== "todos") {
        episodios = episodios.filter(function (e) { return e.categoria === _filtroEpisodio; });
    }

    var grid = document.getElementById("episodiosGrid");
    if (!grid) return;
    grid.innerHTML = "";

    if (episodios.length === 0) {
        grid.innerHTML = '<div class="empty-state"><div class="empty-state-icon">&#127926;</div><div class="empty-state-text">Nenhum episodio em destaque.' + (isAdmin() ? ' Clique em "+ Adicionar Episodio" acima.' : '') + '</div></div>';
        return;
    }

    episodios.forEach(function (e) {
        var epId = extrairSpotifyId(e.url);
        if (!epId) return;
        grid.innerHTML +=
            '<div class="episodio-card" style="position:relative;">' +
                '<div class="episodio-card-embed">' +
                    '<iframe src="https://open.spotify.com/embed/episode/' + esc(epId) + '?theme=0" width="100%" height="232" frameborder="0" allowtransparency="true" allow="encrypted-media" loading="lazy"></iframe>' +
                '</div>' +
                '<div class="episodio-card-info">' +
                    '<span class="episodio-card-title">' + esc(e.titulo || "") + '</span>' +
                    '<span class="episodio-card-meta">' + formatarData(e.data) + '</span>' +
                '</div>' +
                '<div class="episodio-card-actions">' +
                    '<button onclick="deletarEpisodio(\'' + e.id + '\')" title="Excluir">X</button>' +
                '</div>' +
            '</div>';
    });
}

function salvarEpisodio() {
    if (!requireAdmin()) return;
    var url = document.getElementById("episodioUrl").value.trim();
    var titulo = document.getElementById("episodioTitulo").value.trim();
    var cat = document.getElementById("episodioCategoria").value;
    var data = document.getElementById("episodioData").value;

    if (!url) return showToastAviso("Cole o link do episodio do Spotify.");
    if (!extrairSpotifyId(url)) return showToastAviso("Link do Spotify invalido. Use o formato: https://open.spotify.com/episode/...");

    var episodios = getData("episodios");
    episodios.push({ id: gerarId(), url: url, titulo: titulo, categoria: cat, data: data || new Date().toISOString().split("T")[0] });
    setData("episodios", episodios);

    document.getElementById("episodioUrl").value = "";
    document.getElementById("episodioTitulo").value = "";
    document.getElementById("episodioData").value = "";
    document.getElementById("adminEpisodio").style.display = "none";

    renderEpisodios();
    showToastSave("Episodio adicionado!");
}

async function deletarEpisodio(id) {
    if (!requireAdmin()) return;
    if (!await showConfirm("Excluir este episodio?")) return;
    var episodios = getData("episodios").filter(function (e) { return e.id !== id; });
    setData("episodios", episodios);
    renderEpisodios();
}

// ===== LIGHTBOX =====
function abrirLightbox(url, caption) {
    var lb = document.getElementById("lightbox");
    document.getElementById("lightboxImg").src = url;
    document.getElementById("lightboxCaption").textContent = caption || "";
    lb.classList.add("active");
}

function fecharLightbox() {
    document.getElementById("lightbox").classList.remove("active");
}

function abrirLightboxUrl(url) {
    document.getElementById("lightboxImg").src = url;
    document.getElementById("lightboxCaption").textContent = "";
    document.getElementById("lightbox").classList.add("active");
}

// ===== NEWSLETTER =====
function inscreverNewsletter() {
    var email = document.getElementById("newsletterEmail").value.trim();
    var msg = document.getElementById("newsletterMsg");
    if (!email || email.indexOf("@") === -1) {
        msg.textContent = "Digite um e-mail valido.";
        msg.style.display = "block";
        msg.style.color = "#ef4444";
        return;
    }

    var inscritos = getData("newsletter") || [];
    if (inscritos.indexOf(email) !== -1) {
        msg.textContent = "Este e-mail ja esta cadastrado!";
        msg.style.display = "block";
        msg.style.color = "#d4a017";
        return;
    }

    inscritos.push(email);
    setData("newsletter", inscritos);
    document.getElementById("newsletterEmail").value = "";
    msg.textContent = "Inscricao realizada com sucesso!";
    msg.style.display = "block";
    msg.style.color = "#d4a017";
}

function renderNewsletterAdmin() {
    var container = document.getElementById("adminNewsletterList");
    if (!container) return;
    var inscritos = getData("newsletter") || [];
    if (inscritos.length === 0) {
        container.innerHTML = "Nenhum inscrito ainda.";
        return;
    }
    container.innerHTML = "<strong>" + inscritos.length + " inscritos:</strong><br>" + inscritos.join(", ");
}

function exportarNewsletter() {
    if (!requireAdmin()) return;
    var inscritos = getData("newsletter") || [];
    if (inscritos.length === 0) return showToastAviso("Nenhum inscrito.");
    var blob = new Blob([inscritos.join("\n")], { type: "text/plain" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = "inscritos-newsletter.txt";
    a.click();
    URL.revokeObjectURL(url);
}

// ===== ADMIN TOGGLE =====
function toggleAdmin(id) {
    if (!requireAdmin()) return;
    var el = document.getElementById(id);
    if (el) el.style.display = el.style.display === "none" ? "block" : "none";
}

// ===== BACKUP / EXPORT / IMPORT =====
function baixarJsonPortal(nome, data) {
    var blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = nome;
    a.click();
    URL.revokeObjectURL(url);
}

function coletarBackupPortal() {
    var data = {};
    var keys = getPortalUsageKeys();
    keys.forEach(function (k) { data[k] = getData(k); });
    return {
        schema: "esporte-sao-pedro-backup-v2",
        exportedAt: new Date().toISOString(),
        app: "Esporte Sao Pedro",
        data: data,
        local: {
            uploadLedger: (typeof CloudUpload !== "undefined" && CloudUpload.getUploadStats) ? CloudUpload.getUploadStats().items : [],
            usageConfig: getUsageConfig()
        }
    };
}

function exportarDados() {
    if (!requireAdmin()) return;
    baixarJsonPortal("esporte-sao-pedro-backup-" + new Date().toISOString().split("T")[0] + ".json", coletarBackupPortal());
}

function baixarBackupEmergenciaPortal(motivo) {
    var backup = coletarBackupPortal();
    backup.reason = motivo || "backup-emergencia";
    baixarJsonPortal("esporte-sao-pedro-backup-emergencia-" + new Date().toISOString().split("T")[0] + ".json", backup);
}

function normalizarBackupImportado(data) {
    if (data && data.schema === "esporte-sao-pedro-backup-v2" && data.data) return data;
    return {
        schema: "esporte-sao-pedro-backup-v1-legacy",
        exportedAt: null,
        app: "Esporte Sao Pedro",
        data: data || {},
        local: {}
    };
}

async function importarDados(event) {
    if (!requireAdmin()) return;
    var file = event.target.files[0];
    if (!file) return;
    if (!await showConfirm("Antes de importar, sera baixado um backup de emergencia do estado atual. Continuar?")) return;
    baixarBackupEmergenciaPortal("antes-de-importar");

    var reader = new FileReader();
    reader.onload = function (e) {
        try {
            var backup = normalizarBackupImportado(JSON.parse(e.target.result));
            if (!backup.data || typeof backup.data !== "object") throw new Error("Arquivo de backup invalido.");
            Object.keys(backup.data).forEach(function (k) {
                setData(k, backup.data[k]);
            });
            if (backup.local && backup.local.uploadLedger) {
                localStorage.setItem("esp_upload_ledger", JSON.stringify(backup.local.uploadLedger));
            }
            if (backup.local && backup.local.usageConfig) {
                localStorage.setItem(USAGE_CONFIG_KEY, JSON.stringify(backup.local.usageConfig));
            }
            showToastSave("Dados importados com sucesso! Recarregando...");
            location.reload();
        } catch (err) {
            showToastErro("Erro ao importar: " + err.message);
        }
    };
    reader.readAsText(file);
}

async function limparDados() {
    if (!requireAdmin()) return;
    if (!await showConfirm("ATENCAO: Isso vai apagar TODOS os dados do portal. Deseja continuar?")) return;
    if (!await showConfirm("Tem certeza? Um backup de emergencia sera baixado antes da limpeza.")) return;
    baixarBackupEmergenciaPortal("antes-de-limpar-dados");

    var keys = Object.keys(localStorage).filter(function (k) { return k.indexOf("esp_") === 0; });
    keys.forEach(function (k) { localStorage.removeItem(k); });
    showToastSave("Dados limpos. Recarregando...");
    location.reload();
}

function atualizarStorageInfo() {
    var total = 0;
    Object.keys(localStorage).forEach(function (k) {
        if (k.indexOf("esp_") === 0) {
            total += (localStorage.getItem(k) || "").length * 2;
        }
    });
    var el = document.getElementById("storageInfo");
    if (el) {
        var kb = (total / 1024).toFixed(1);
        el.textContent = "Dados armazenados: " + kb + " KB (limite recomendado: 5 MB)";
    }
}

// ===== DASHBOARD DE USO DO PORTAL (ADMIN) =====
var USAGE_CONFIG_KEY = "esp_usage_config";
var USAGE_DEFAULT_CONFIG = {
    textLimitBytes: 500 * 1024 * 1024,
    imageLimitBytes: 25 * 1024 * 1024 * 1024,
    averageImageBytes: Math.round(1.5 * 1024 * 1024)
};
var PORTAL_USAGE_KEYS = [
    "noticias", "jogos", "atletas", "galeria", "videos", "episodios", "patrocinadores",
    "campeonatos", "opinioes", "eventos", "enquetes", "conquistas", "resumos",
    "times", "pautas", "newsletter", "sobre", "site_logo", "live", "views", "placar_vivo", "monitor_pautas", "tv_programacao", "tv_episodios",
    "radio_config", "radio_programacao", "radio_arquivos"
];

// ===== SISTEMA TV SÃO PEDRO =====
var TV_SESSAO_CACHE = {};
var TV_CONTADOR_VISUALIZACOES = {};

function getTvEpisodios() {
    var cached = SupaDB.getCache()["tv_episodios"];
    if (cached !== undefined && cached !== null) return cached;
    var local = null;
    try { local = JSON.parse(localStorage.getItem("esp_tv_episodios") || "null"); } catch (e) {}
    if (local && local.length) return local;
    SupaDB.getItem("tv_episodios").then(function (data) {
        if (data && data.length) {
            try { localStorage.setItem("esp_tv_episodios", JSON.stringify(data)); } catch (e) {}
        }
    });
    return local || [];
}

function getTvProgramacao() {
    var cached = SupaDB.getCache()["tv_programacao"];
    if (cached !== undefined && cached !== null) return cached;
    var local = null;
    try { local = JSON.parse(localStorage.getItem("esp_tv_programacao") || "null"); } catch (e) {}
    if (local && local.length) return local;
    SupaDB.getItem("tv_programacao").then(function (data) {
        if (data && data.length) {
            try { localStorage.setItem("esp_tv_programacao", JSON.stringify(data)); } catch (e) {}
        }
    });
    return local || [];
}

function setTvProgramacao(data) {
    SupaDB.setItem("tv_programacao", data);
}

function setTvEpisodios(data) {
    SupaDB.setItem("tv_episodios", data);
}

function adicionarTvEpisodio(data, url, tipo, titulo, hora) {
    if (!requireAdmin()) return;
    var episodios = getTvEpisodios();
    var episodio = {
        id: gerarId(),
        data: data || new Date().toISOString().split('T')[0],
        url: url || '',
        tipo: tipo || 'youtube',
        titulo: titulo || 'Novo Episodio',
        hora: hora || '00:00',
        ativo: true,
        visualizarAntesData: false
    };
    episodios.push(episodio);
    localStorage.setItem("esp_tv_episodios", JSON.stringify(episodios));
    setTvEpisodios(episodios);
    renderizarTvEpisodios();
    renderAdminTvEpisodiosList();
    showToastSave("Episodio adicionado!");
}

function removerTvEpisodio(id) {
    if (!requireAdmin()) return;
    var episodios = getTvEpisodios().filter(function(e) { return e.id !== id; });
    localStorage.setItem("esp_tv_episodios", JSON.stringify(episodios));
    setTvEpisodios(episodios);
    renderizarTvEpisodios();
    renderAdminTvEpisodiosList();
    showToastSave("Episodio removido!");
}

function contarVisualizacaoTv(episodioId) {
    if (!TV_CONTADOR_VISUALIZACOES[episodioId]) {
        TV_CONTADOR_VISUALIZACOES[episodioId] = true;
        delete SupaDB.getCache()["views"];
        SupaDB.getItem("views").then(function(freshViews) {
            if (!freshViews || Array.isArray(freshViews) || typeof freshViews !== "object") freshViews = {};
            var key = "tv_epi_" + episodioId;
            freshViews[key] = (freshViews[key] || 0) + 1;
            setData("views", freshViews);
        });
    }
}

function tvHojeLocal() {
    var d = new Date();
    return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2);
}

function tvDataLocal(data, hora) {
    var partesData = String(data || "").split("-");
    var partesHora = String(hora || "00:00").split(":");
    return new Date(
        parseInt(partesData[0], 10) || 1970,
        (parseInt(partesData[1], 10) || 1) - 1,
        parseInt(partesData[2], 10) || 1,
        parseInt(partesHora[0], 10) || 0,
        parseInt(partesHora[1], 10) || 0,
        0
    );
}

function renderizarTvEpisodios() {
    var container = document.getElementById("tvEpisodiosGrid");
    if (!container) return;
    var episodios = getTvEpisodios();
    container.innerHTML = "";
    if (episodios.length === 0) {
        container.innerHTML = '<div class="empty-state"><div class="empty-state-icon">&#129313;</div><div class="empty-state-text">Nenhum episodio adicionado. Logue como admin para adicionar.</div></div>';
        return;
    }
    episodios.forEach(function(ep) {
        container.innerHTML += '<div class="video-card" onclick="abrirTvEpisodio(\'' + ep.id + '\')">' +
            '<div class="video-card-embed">' +
                '<iframe src="' + getTvEmbedUrl(ep.url, ep.tipo) + '" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen loading="lazy"></iframe>' +
            '</div>' +
            '<div class="video-card-info">' +
                '<strong>' + esc(ep.titulo) + '</strong>' +
                '<span class="video-card-cat">' + ep.tipo + ' • ' + ep.data + '</span>' +
            '</div>' +
        '</div>';
    });
}

function getTvEmbedUrl(url, tipo) {
    if (!url) return "";
    if (tipo === "youtube") {
        var match = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/|live\/))([a-zA-Z0-9_-]{11})/);
        return match ? "https://www.youtube.com/embed/" + match[1] + "?autoplay=1&playsinline=1&mute=1" : "";
    }
    if (tipo === "twitch") {
        var vMatch = url.match(/twitch\.tv\/videos\/(\d+)/i);
        if (vMatch) return "https://player.twitch.tv/?video=v" + vMatch[1] + "&parent=" + location.hostname + "&autoplay=true";
        var cMatch = url.match(/twitch\.tv\/([a-zA-Z0-9_]+)/i);
        return cMatch ? "https://player.twitch.tv/?channel=" + cMatch[1] + "&parent=" + location.hostname + "&autoplay=true" : "";
    }
    if (tipo === "facebook") {
        return "https://www.facebook.com/plugins/video.php?href=" + encodeURIComponent(url) + "&show_text=0&autoplay=1";
    }
    if (tipo === "instagram") {
        var match = url.match(/instagram\.com\/p\/([a-zA-Z0-9_-]+)/);
        return match ? "https://www.instagram.com/p/" + match[1] + "/embed/" : url;
    }
    return url;
}

function abrirTvEpisodio(id) {
    var episodios = getTvEpisodios();
    var ep = episodios.find(function(e) { return e.id === id; });
    if (!ep) return;
    contarVisualizacaoTv(id);
    var modal = document.getElementById("tvEpisodioModal");
    if (!modal) {
        modal = document.createElement("div");
        modal.id = "tvEpisodioModal";
        document.body.appendChild(modal);
    }
    modal.innerHTML = '<div class="modal-overlay active" onclick="fecharTvEpisodioModal()">' +
        '<div class="modal modal-wide" onclick="event.stopPropagation()">' +
            '<button class="modal-close" onclick="fecharTvEpisodioModal()">&times;</button>' +
            '<h2>' + esc(ep.titulo) + '</h2>' +
            '<div class="video-embed">' +
                '<iframe src="' + getTvEmbedUrl(ep.url, ep.tipo) + '" allowfullscreen allow="autoplay; fullscreen"></iframe>' +
            '</div>' +
            '<div class="episodio-info">' +
                '<p><strong>Tipo:</strong> ' + ep.tipo + '</p>' +
                '<p><strong>Data:</strong> ' + ep.data + '</p>' +
                '<p><strong>Horario:</strong> ' + ep.hora + '</p>' +
            '</div>' +
        '</div>' +
    '</div>';
    modal.style.display = "flex";
}

function fecharTvEpisodioModal() {
    var modal = document.getElementById("tvEpisodioModal");
    if (modal) modal.remove();
}

function renderizarProgramacaoTv() {
    var container = document.getElementById("programacaoTvGrid");
    if (!container) return;
    var agora = new Date();
    var programacao = getTvProgramacao();
    var hoje = tvHojeLocal();
    var itensHoje = programacao.filter(function(p) { return p.data === hoje; });
    container.innerHTML = "";
    if (itensHoje.length === 0) {
        container.innerHTML = '<div class="empty-state"><div class="empty-state-icon">📅</div><div class="empty-state-text">Nenhuma programacao para hoje.</div></div>';
    } else {
        container.innerHTML = '<div class="section-header"><h3>Programacao de Hoje</h3></div><div class="programacao-grid">';
        itensHoje.forEach(function(p) {
            var passou = agora > tvDataLocal(p.data, p.hora);
            container.innerHTML += '<div class="programacao-card' + (passou ? ' programacao-passou' : '') + '">' +
                '<div class="programacao-info">' +
                    '<h4>' + esc(p.titulo) + '</h4>' +
                    '<p>' + p.data + ' às ' + p.hora + '</p>' +
                '</div>' +
                (!passou ? '<div class="programacao-live-badge">AO VIVO</div>' : '') +
            '</div>';
        });
        container.innerHTML += '</div>';
    }
}

function renderizarProgramacaoTvProximos() {
    var container = document.getElementById("programacaoTvProximos");
    if (!container) return;
    var agora = new Date();
    var programacao = getTvProgramacao();
    var hoje = tvHojeLocal();
    var itensProximos = programacao.filter(function(p) {
        if (p.data < hoje) return false;
        var pDate = tvDataLocal(p.data, p.hora);
        var diff = (pDate - agora) / (1000 * 60 * 60);
        return diff > 0 && diff <= 48;
    }).slice(0, 6);
    container.innerHTML = "";
    if (itensProximos.length === 0) {
        container.innerHTML = '<div class="empty-state"><div class="empty-state-icon">📅</div><div class="empty-state-text">Nenhum programa proximo a transmissao.</div></div>';
        return;
    }
    container.innerHTML = '<div class="section-header"><h3>Proximos a transmissao</h3></div><div class="programacao-grid">';
    itensProximos.forEach(function(p) {
        var diff = tvDataLocal(p.data, p.hora) - agora;
        var horas = Math.floor(diff / (1000 * 60 * 60));
        var texto = '';
        if (horas < 24) texto = horas + ' horas';
        else texto = Math.floor(horas / 24) + ' dias';
        container.innerHTML += '<div class="programacao-card" onclick="abrirTvPrograma(\'' + p.id + '\')">' +
            '<div class="programacao-info">' +
                '<h4>' + esc(p.titulo) + '</h4>' +
                '<p>' + p.data + ' às ' + p.hora + '</p>' +
                '<span class="programacao-texto">' + texto + ' a partir de agora</span>' +
            '</div>' +
        '</div>';
    });
    container.innerHTML += '</div>';
}

function getTvPrograma(id) { return getData("tv_programacao").find(function(p) { return p.id === id; }); }

function abrirTvPrograma(id) {
    var p = getTvPrograma(id);
    if (!p) return;
    var container = document.getElementById("tvProgramaContent");
    if (!container) return;
    container.innerHTML = '<h2>' + esc(p.titulo) + '</h2>' +
        '<p><strong>Data:</strong> ' + p.data + '</p>' +
        '<p><strong>Horario:</strong> ' + p.hora + '</p>' +
        '<p><strong>Duracao:</strong> ' + p.duracao + ' min</p>' +
        '<div class="video-embed">' +
            '<iframe src="' + getTvEmbedUrl(p.url, p.tipo) + '" allowfullscreen allow="autoplay; fullscreen"></iframe>' +
        '</div>';
    document.getElementById("tvProgramaModal").classList.add("active");
}

function fecharTvProgramaModal() {
    var modal = document.getElementById("tvProgramaModal");
    if (modal) modal.classList.remove("active");
}

function editarTvPrograma(id) {
    var programas = getTvProgramacao();
    var p = programas.find(function(programa) { return programa.id === id; });
    if (!p) return;
    document.getElementById("tvProgTitulo").value = p.titulo || '';
    document.getElementById("tvProgData").value = p.data || '';
    document.getElementById("tvProgHora").value = p.hora || '';
    document.getElementById("tvProgUrl").value = p.url || '';
    document.getElementById("tvProgTipo").value = p.tipo || 'youtube';
    document.getElementById("tvProgDuracao").value = p.duracao || '60';
    _tvEditando = id;
    document.getElementById("tvProgSalvarBtn").textContent = "Atualizar Programa";
    window.scrollTo({ top: document.getElementById("tvAdminPanel").offsetTop - 100, behavior: "smooth" });
}

function salvarTvPrograma() {
    if (!requireAdmin()) return;
    var titulo = document.getElementById("tvProgTitulo").value.trim();
    var data = document.getElementById("tvProgData").value;
    var hora = document.getElementById("tvProgHora").value;
    var url = document.getElementById("tvProgUrl").value.trim();
    var tipo = document.getElementById("tvProgTipo").value;
    var duracao = parseInt(document.getElementById("tvProgDuracao").value) || 60;
    if (!titulo || !data || !hora || !url) return showToastAviso("Preencha todos os campos obrigatorios.");
    var programas = getTvProgramacao();
    var novo = {
        id: _tvEditando ? _tvEditando : gerarId(),
        titulo: titulo,
        data: data,
        hora: hora,
        url: url,
        tipo: tipo,
        duracao: duracao
    };
    if (_tvEditando) {
        var idx = programas.findIndex(function(p) { return p.id === _tvEditando; });
        if (idx !== -1) programas[idx] = novo;
    } else {
        programas.push(novo);
    }
    _tvEditando = null;
    localStorage.setItem("esp_tv_programacao", JSON.stringify(programas));
    setTvProgramacao(programas);
    renderizarProgramacaoTv();
    renderAdminTvProgramacaoList();
    document.getElementById("tvProgTitulo").value = "";
    document.getElementById("tvProgData").value = "";
    document.getElementById("tvProgHora").value = "";
    document.getElementById("tvProgUrl").value = "";
    document.getElementById("tvProgSalvarBtn").textContent = "Agendar Programa";
    showToastSave("Programa agendado com sucesso!");
}

function removerTvPrograma(id) {
    if (!requireAdmin()) return;
    if (!confirm("Excluir este programa?")) return;
    var programas = getTvProgramacao().filter(function(p) { return p.id !== id; });
    setTvProgramacao(programas);
    renderizarProgramacaoTv();
    showToastSave("Programa removido!");
}

var _tvEditando = null;

function toggleAdminTv() {
    var panel = document.getElementById("tvAdminPanel");
    if (!panel) return;
    if (panel.style.display === "none") {
        panel.style.display = "";
    } else {
        panel.style.display = "none";
    }
}

function limparFormularioTv() {
    document.getElementById("tvProgTitulo").value = "";
    document.getElementById("tvProgData").value = "";
    document.getElementById("tvProgHora").value = "";
    document.getElementById("tvProgUrl").value = "";
    document.getElementById("tvProgTipo").value = "youtube";
    document.getElementById("tvProgDuracao").value = "60";
    _tvEditando = null;
    var btn = document.getElementById("tvProgSalvarBtn");
    if (btn) btn.textContent = "Agendar Programa";
}

function navegarParaTv() {
    window.location.href = "tv/";
}

function renderizarPaginaTv() {
    var secao = document.getElementById("secao-tv-esporte");
    if (!secao) return;
    secao.innerHTML = '<div class="container">' +
        '<div class="tv-header">' +
            '<h2>TV Esporte Sao Pedro - Programacao Completa</h2>' +
            '<p>Acompanhe todos os esportes ao vivo e gravados do Esporte Sao Pedro</p>' +
            '<div style="margin:16px auto 12px;max-width:960px;">' +
                '<div style="position:relative;width:100%;aspect-ratio:16/9;background:#060e1a;border-radius:14px;overflow:hidden;border:1px solid rgba(148,163,184,0.22);box-shadow:0 12px 30px rgba(0,0,0,0.35);">' +
                    '<iframe id="tvPortalPlayer" src="https://www.youtube.com/embed/live_stream?channel=UC-CiEumrCxDCA_qnQ9xZkqw&amp;rel=0&amp;playsinline=1" title="TV Esporte Sao Pedro ao vivo" style="position:absolute;inset:0;width:100%;height:100%;border:0;" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>' +
                '</div>' +
                '<div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin-top:12px;">' +
                    '<a href="tv/" class="btn btn-primary" style="display:inline-flex;align-items:center;gap:6px;">Abrir pagina dedicada da TV (/tv)</a>' +
                    '<a href="https://www.youtube.com/@ESPORTESAOPEDRO/streams" target="_blank" rel="noopener noreferrer" class="btn btn-secondary" style="display:inline-flex;align-items:center;gap:6px;">Ver no YouTube</a>' +
                '</div>' +
            '</div>' +
            '<div class="tv-stats">' +
                '<div class="tv-stat">' +
                    '<span class="tv-stat-num" id="tvEpisodiosCountAdmin">0</span>' +
                    '<span class="tv-stat-label">Episodios</span>' +
                '</div>' +
                '<div class="tv-stat">' +
                    '<span class="tv-stat-num" id="tvProgramacaoCountAdmin">0</span>' +
                    '<span class="tv-stat-label">Programas Agendados</span>' +
                '</div>' +
            '</div>' +
        '</div>' +
        '<div class="tv-grid">' +
            '<div class="tv-section">' +
                '<h3>Episodios Recentes</h3>' +
                '<div id="tvEpisodiosGrid" class="video-grid"></div>' +
            '</div>' +
            '<div class="tv-section">' +
                '<h3>Programacao de Hoje</h3>' +
                '<div id="programacaoTvGrid" class="programacao-grid"></div>' +
            '</div>' +
        '</div>' +
        '<div class="tv-section" id="programacaoTvProximosSection">' +
            '<h3>Proximos a Transmissao</h3>' +
            '<div id="programacaoTvProximos" class="programacao-grid"></div>' +
        '</div>' +
        '<div class="tv-section admin-only" id="tvAdminPanel">' +
            '<h3>Gerenciar TV Esporte Sao Pedro</h3>' +
            '<div class="admin-form" style="display:block;margin-top:12px;border-color:var(--cinza-200);">' +
                '<h4>Agendar Novo Programa</h4>' +
                '<input type="text" id="tvProgTitulo" placeholder="Titulo do programa">' +
                '<input type="date" id="tvProgData">' +
                '<input type="time" id="tvProgHora">' +
                '<input type="text" id="tvProgUrl" placeholder="URL do video (YouTube, Twitch, etc.)">' +
                '<select id="tvProgTipo">' +
                    '<option value="youtube">YouTube</option>' +
                    '<option value="twitch">Twitch</option>' +
                    '<option value="facebook">Facebook</option>' +
                    '<option value="instagram">Instagram</option>' +
                '</select>' +
                '<input type="number" id="tvProgDuracao" placeholder="Duracao (min)" min="1" value="60">' +
                '<button type="button" class="btn btn-primary" onclick="salvarTvPrograma()" id="tvProgSalvarBtn">Agendar Programa</button>' +
                '<button type="button" class="btn btn-secondary" onclick="limparFormularioTv()">Cancelar</button>' +
            '</div>' +
            '<div style="margin-top:20px;">' +
                '<h4>Episodios</h4>' +
                '<div id="adminTvEpisodiosList" style="margin-top:8px;"></div>' +
            '</div>' +
            '<div style="margin-top:20px;">' +
                '<h4>Programacao Agendada</h4>' +
                '<div id="adminTvProgramacaoList" style="margin-top:8px;"></div>' +
            '</div>' +
        '</div>' +
    '</div>';
    SupaDB.getItem("tv_programacao").then(function(programacao) {
        if (programacao && programacao.length) {
            try { localStorage.setItem("esp_tv_programacao", JSON.stringify(programacao)); } catch (e) {}
        }
        SupaDB.getItem("tv_episodios").then(function(episodios) {
            if (episodios && episodios.length) {
                try { localStorage.setItem("esp_tv_episodios", JSON.stringify(episodios)); } catch (e) {}
            }
            atualizarEstatisticasTv();
            renderizarTvEpisodios();
            renderizarProgramacaoTv();
            renderizarProgramacaoTvProximos();
            verificarProgramaAhora();
            if (isAdmin()) {
                renderAdminTvEpisodiosList();
                renderAdminTvProgramacaoList();
            }
        });
    });
    SupaDB.getItem("live").then(function(live) {
        var iframe = document.getElementById("tvPortalPlayer");
        if (!iframe || !live || !live.ativa || !live.url) return;
        var embed = extrairEmbedUrl(live.url);
        if (embed && embed.tipo === "embed" && embed.embedUrl && /^https:\/\/(www\.youtube\.com|www\.youtube-nocookie\.com|player\.twitch\.tv|www\.facebook\.com)\//i.test(embed.embedUrl)) {
            iframe.src = embed.embedUrl;
        }
    });
    if (_tvCheckInterval) clearInterval(_tvCheckInterval);
    _tvCheckInterval = setInterval(verificarProgramaAhora, 60000);
    verificarProgramaAhora();
}

var _tvCheckInterval = null;

function verificarProgramaAhora() {
    var secao = document.getElementById("secao-tv-esporte");
    if (!secao) return;
    var agora = new Date();
    var programacao = getTvProgramacao();
    if (!programacao || programacao.length === 0) return;
    var hoje = tvHojeLocal();
    var agoraMs = agora.getTime();
    programacao.forEach(function(p) {
        if (p.data !== hoje) return;
        var inicio = tvDataLocal(p.data, p.hora).getTime();
        var fim = inicio + ((p.duracao || 60) * 60000);
        if (agoraMs >= inicio && agoraMs <= fim) {
            var modal = document.getElementById("tvProgramaModal");
            if (!modal || !modal.classList.contains("active")) {
                abrirTvPrograma(p.id);
            }
        }
    });
}

function atualizarEstatisticasTv() {
    var eCount = document.getElementById("tvEpisodiosCountAdmin");
    var pCount = document.getElementById("tvProgramacaoCountAdmin");
    if (eCount) {
        var eps = getTvEpisodios();
        eCount.textContent = eps ? eps.length : 0;
    }
    if (pCount) {
        var progs = getTvProgramacao();
        pCount.textContent = progs ? progs.length : 0;
}
}

function renderAdminTvEpisodiosList() {
    var el = document.getElementById("adminTvEpisodiosList");
    if (!el || !isAdmin()) return;
    var episodios = getTvEpisodios();
    if (episodios.length === 0) {
        el.innerHTML = '<p style="color:#94a3b8;font-size:0.85rem;">Nenhum episodio cadastrado.</p>';
        return;
    }
    el.innerHTML = episodios.map(function(ep) {
        return '<div style="display:flex;align-items:center;gap:10px;padding:10px;background:var(--cinza-50);border-radius:6px;margin-bottom:6px;border:1px solid var(--cinza-100);">' +
            '<div style="flex:1;min-width:0;">' +
                '<strong style="font-size:0.85rem;">' + esc(ep.titulo) + '</strong>' +
                '<span style="font-size:0.72rem;color:#64748b;margin-left:8px;">' + esc(ep.tipo) + ' • ' + ep.data + '</span>' +
            '</div>' +
            '<button class="btn btn-danger btn-sm" onclick="removerTvEpisodio(\'' + ep.id + '\')" style="padding:4px 10px;font-size:0.75rem;">Remover</button>' +
        '</div>';
    }).join("");
}

function renderAdminTvProgramacaoList() {
    var el = document.getElementById("adminTvProgramacaoList");
    if (!el || !isAdmin()) return;
    var programas = getTvProgramacao();
    if (programas.length === 0) {
        el.innerHTML = '<p style="color:#94a3b8;font-size:0.85rem;">Nenhum programa agendado.</p>';
        return;
    }
    el.innerHTML = programas.sort(function(a,b){ return (a.data||"").localeCompare(b.data||"") || (a.hora||"").localeCompare(b.hora||""); }).map(function(p) {
        return '<div style="display:flex;align-items:center;gap:10px;padding:10px;background:var(--cinza-50);border-radius:6px;margin-bottom:6px;border:1px solid var(--cinza-100);">' +
            '<div style="flex:1;min-width:0;">' +
                '<strong style="font-size:0.85rem;">' + esc(p.titulo) + '</strong>' +
                '<span style="font-size:0.72rem;color:#64748b;margin-left:8px;">' + esc(p.data) + ' as ' + esc(p.hora) + '</span>' +
            '</div>' +
            '<button class="btn btn-danger btn-sm" onclick="removerTvPrograma(\'' + p.id + '\')" style="padding:4px 10px;font-size:0.75rem;">Remover</button>' +
        '</div>';
    }).join("");
}

function bytesPortal(value) {
    var text = typeof value === "string" ? value : JSON.stringify(value == null ? null : value);
    if (typeof Blob !== "undefined") return new Blob([text]).size;
    return text.length * 2;
}

function formatarBytesPortal(bytes) {
    bytes = Math.max(0, bytes || 0);
    var units = ["B", "KB", "MB", "GB"];
    var size = bytes;
    var unit = 0;
    while (size >= 1024 && unit < units.length - 1) {
        size = size / 1024;
        unit++;
    }
    var decimals = unit === 0 ? 0 : (size >= 10 ? 1 : 2);
    return size.toFixed(decimals) + " " + units[unit];
}

function getUsageConfig() {
    var config = {};
    try { config = JSON.parse(localStorage.getItem(USAGE_CONFIG_KEY) || "{}") || {}; }
    catch (e) { config = {}; }
    return {
        textLimitBytes: parseInt(config.textLimitBytes, 10) || USAGE_DEFAULT_CONFIG.textLimitBytes,
        imageLimitBytes: parseInt(config.imageLimitBytes, 10) || USAGE_DEFAULT_CONFIG.imageLimitBytes,
        averageImageBytes: parseInt(config.averageImageBytes, 10) || USAGE_DEFAULT_CONFIG.averageImageBytes
    };
}

function preencherConfiguracaoUsoPortal(config) {
    var textLimit = document.getElementById("usageTextLimitMb");
    var imageLimit = document.getElementById("usageImageLimitGb");
    var averageImage = document.getElementById("usageAverageImageMb");
    if (textLimit) textLimit.value = Math.round(config.textLimitBytes / 1024 / 1024);
    if (imageLimit) imageLimit.value = Math.round(config.imageLimitBytes / 1024 / 1024 / 1024);
    if (averageImage) averageImage.value = (config.averageImageBytes / 1024 / 1024).toFixed(1);
}

function salvarConfiguracaoUsoPortal() {
    if (!isAdmin()) return;
    var textLimitMb = parseFloat(document.getElementById("usageTextLimitMb").value) || 500;
    var imageLimitGb = parseFloat(document.getElementById("usageImageLimitGb").value) || 25;
    var averageImageMb = parseFloat(document.getElementById("usageAverageImageMb").value) || 1.5;
    var config = {
        textLimitBytes: Math.max(1, textLimitMb) * 1024 * 1024,
        imageLimitBytes: Math.max(1, imageLimitGb) * 1024 * 1024 * 1024,
        averageImageBytes: Math.max(0.1, averageImageMb) * 1024 * 1024
    };
    try { localStorage.setItem(USAGE_CONFIG_KEY, JSON.stringify(config)); } catch (e) {}
    renderDashboardUsoPortal();
    showToastSave("Limites do dashboard salvos.");
}

function getPortalUsageKeys() {
    var keys = {};
    PORTAL_USAGE_KEYS.forEach(function (key) { keys[key] = true; });
    var cache = SupaDB.getCache();
    Object.keys(cache).forEach(function (key) { keys[key] = true; });
    Object.keys(localStorage).forEach(function (key) {
        if (key.indexOf("esp_") === 0) {
            var clean = key.replace(/^esp_/, "");
            if (clean !== "upload_ledger" && clean !== "usage_config" && clean !== "admin" &&
                clean.indexOf("demo_") !== 0 && clean.indexOf("voto_") !== 0) keys[clean] = true;
        }
    });
    return Object.keys(keys).sort();
}

function getPortalUsageValue(key) {
    var cache = SupaDB.getCache();
    if (cache[key] !== undefined) return cache[key];
    try {
        var local = localStorage.getItem("esp_" + key);
        if (local !== null) return JSON.parse(local);
    } catch (e) {}
    return null;
}

function isImageUrlPortal(value) {
    if (typeof value !== "string") return false;
    if (!/^https?:\/\//i.test(value)) return false;
    return /res\.cloudinary\.com\/[^/]+\/image\/upload/i.test(value) ||
        /\.(jpg|jpeg|png|gif|webp|svg)(\?|#|$)/i.test(value);
}

function coletarUrlsImagemPortal(value, urls, depth) {
    if (depth > 12 || value == null) return;
    if (typeof value === "string") {
        if (isImageUrlPortal(value)) urls[value] = true;
        return;
    }
    if (Array.isArray(value)) {
        value.forEach(function (item) { coletarUrlsImagemPortal(item, urls, depth + 1); });
        return;
    }
    if (typeof value === "object") {
        Object.keys(value).forEach(function (key) { coletarUrlsImagemPortal(value[key], urls, depth + 1); });
    }
}

function getUploadLedgerPortal() {
    if (typeof CloudUpload !== "undefined" && CloudUpload.getUploadStats) {
        return CloudUpload.getUploadStats().items || [];
    }
    try { return JSON.parse(localStorage.getItem("esp_upload_ledger") || "[]"); }
    catch (e) { return []; }
}

function getLocalStorageUsagePortal() {
    var total = 0;
    Object.keys(localStorage).forEach(function (key) {
        total += bytesPortal(key) + bytesPortal(localStorage.getItem(key) || "");
    });
    return total;
}

function pctUsoPortal(usado, limite) {
    if (!limite) return 0;
    return Math.min(100, Math.round((usado / limite) * 1000) / 10);
}

function classeUsoPortal(pct) {
    if (pct >= 90) return "danger";
    if (pct >= 75) return "warning";
    return "ok";
}

function renderUsageCardPortal(title, usedBytes, limitBytes, meta) {
    var pct = pctUsoPortal(usedBytes, limitBytes);
    var restante = Math.max(0, limitBytes - usedBytes);
    var classe = classeUsoPortal(pct);
    return '<div class="usage-card ' + classe + '">' +
        '<div class="usage-card-top">' +
            '<span class="usage-card-title">' + esc(title) + '</span>' +
            '<span class="usage-card-pct">' + pct + '%</span>' +
        '</div>' +
        '<div class="usage-card-value">' + formatarBytesPortal(usedBytes) + '</div>' +
        '<div class="usage-card-meta">' + esc(meta || "") + '</div>' +
        '<div class="usage-meter"><span style="width:' + pct + '%"></span></div>' +
        '<div class="usage-card-foot">Restante estimado: ' + formatarBytesPortal(restante) + '</div>' +
    '</div>';
}

function renderDashboardUsoPortal() {
    var el = document.getElementById("usageDashboard");
    if (!el || !isAdmin()) return;
    var config = getUsageConfig();
    preencherConfiguracaoUsoPortal(config);

    var keys = getPortalUsageKeys();
    var totalTextBytes = 0;
    var rows = [];
    var imageUrls = {};

    keys.forEach(function (key) {
        var value = getPortalUsageValue(key);
        var bytes = bytesPortal(value);
        var items = Array.isArray(value) ? value.length : (value && typeof value === "object" ? Object.keys(value).length : (value == null ? 0 : 1));
        totalTextBytes += bytes;
        rows.push({ key: key, bytes: bytes, items: items });
        coletarUrlsImagemPortal(value, imageUrls, 0);
    });

    rows.sort(function (a, b) { return b.bytes - a.bytes; });

    var urls = Object.keys(imageUrls);
    var ledger = getUploadLedgerPortal();
    var ledgerMap = {};
    ledger.forEach(function (item) {
        if (item && item.url) ledgerMap[item.url] = parseInt(item.size, 10) || 0;
    });

    var measuredImageBytes = 0;
    var measuredImageCount = 0;
    var unknownImageCount = 0;
    var cloudinaryCount = 0;

    urls.forEach(function (url) {
        if (/res\.cloudinary\.com/i.test(url)) cloudinaryCount++;
        if (ledgerMap[url]) {
            measuredImageBytes += ledgerMap[url];
            measuredImageCount++;
        } else {
            unknownImageCount++;
        }
    });

    var estimatedUnknownBytes = unknownImageCount * config.averageImageBytes;
    var imageTotalBytes = measuredImageBytes + estimatedUnknownBytes;
    var localStorageBytes = getLocalStorageUsagePortal();
    var localStorageLimit = 5 * 1024 * 1024;
    var supaStatus = SupaDB.isReady() ? "Sincronizacao carregada" : "Ainda carregando";

    var html = '<div class="usage-grid">' +
        renderUsageCardPortal("Banco de textos", totalTextBytes, config.textLimitBytes, keys.length + " colecoes monitoradas | " + supaStatus) +
        renderUsageCardPortal("Servidor de imagens", imageTotalBytes, config.imageLimitBytes, urls.length + " imagens no portal | " + cloudinaryCount + " Cloudinary") +
        renderUsageCardPortal("Cache do navegador", localStorageBytes, localStorageLimit, "Uso local neste dispositivo") +
    '</div>';

    html += '<div class="usage-breakdown">' +
        '<div class="usage-breakdown-card">' +
            '<h4>Imagens</h4>' +
            '<p><strong>' + measuredImageCount + '</strong> com tamanho real salvo (' + formatarBytesPortal(measuredImageBytes) + ')</p>' +
            '<p><strong>' + unknownImageCount + '</strong> antigas sem tamanho salvo (estimativa: ' + formatarBytesPortal(estimatedUnknownBytes) + ')</p>' +
            '<p><strong>' + ledger.length + '</strong> uploads registrados a partir deste navegador</p>' +
        '</div>' +
        '<div class="usage-breakdown-card">' +
            '<h4>Maiores colecoes de texto</h4>' +
            '<div class="usage-table">';

    rows.slice(0, 8).forEach(function (row) {
        html += '<div class="usage-row">' +
            '<span>' + esc(row.key) + ' <small>' + row.items + ' item(ns)</small></span>' +
            '<strong>' + formatarBytesPortal(row.bytes) + '</strong>' +
        '</div>';
    });

    html += '</div></div></div>';

    var recommendations = [];
    var textPct = pctUsoPortal(totalTextBytes, config.textLimitBytes);
    var imagePct = pctUsoPortal(imageTotalBytes, config.imageLimitBytes);
    var localPct = pctUsoPortal(localStorageBytes, localStorageLimit);

    if (textPct >= 90) recommendations.push("Banco de textos perto do limite de controle: faca backup e planeje limpeza ou migracao.");
    else if (textPct >= 75) recommendations.push("Banco de textos em atencao: acompanhe antes de publicar muitas materias longas.");
    if (imagePct >= 90) recommendations.push("Imagens perto do limite de controle: otimize fotos novas e considere limpar arquivos antigos.");
    else if (imagePct >= 75) recommendations.push("Imagens em atencao: prefira fotos comprimidas e evite duplicadas.");
    if (localPct >= 75) recommendations.push("Cache local alto: exporte backup e limpe dados locais se o navegador ficar pesado.");
    if (unknownImageCount > 0) recommendations.push("Algumas imagens antigas nao tem tamanho real salvo; os proximos uploads passam a ser medidos automaticamente.");
    if (recommendations.length === 0) recommendations.push("Uso saudavel. Continue publicando normalmente e acompanhe este painel periodicamente.");

    html += '<div class="usage-alerts"><h4>Leitura rapida</h4><ul>';
    recommendations.forEach(function (text) {
        html += '<li>' + esc(text) + '</li>';
    });
    html += '</ul><p class="usage-note">Observacao: por seguranca, este painel nao usa chaves secretas do Cloudinary ou Supabase. Ele mede o conteudo visivel no portal e compara com os limites de controle configurados acima.</p></div>';

    el.innerHTML = html;
}

// ===== SCROLL TO TOP =====
function initScrollTop() {
    var btn = document.getElementById("scrollTopBtn");
    window.addEventListener("scroll", function () {
        if (window.scrollY > 400) {
            btn.classList.add("visible");
        } else {
            btn.classList.remove("visible");
        }
    });
}

// ===== TRANSMISSAO AO VIVO =====
function getLive() {
    var cached = SupaDB.getCache()["live"];
    if (cached !== undefined) return cached;
    try { return JSON.parse(localStorage.getItem("esp_live") || "null"); }
    catch (e) { return null; }
}

function extrairEmbedUrl(url) {
    if (!url) return { embedUrl: "", tipo: "embed" };
    // Instagram: nao permite iframe, abre em nova aba
    if (/instagram\.com\//i.test(url)) return { embedUrl: url, tipo: "redirect" };
    // YouTube
    var ytId = extrairYoutubeId(url);
    if (ytId) return { embedUrl: "https://www.youtube.com/embed/" + ytId + "?autoplay=1&playsinline=1", tipo: "embed" };
    // Twitch
    var twitchMatch = url.match(/twitch\.tv\/([a-zA-Z0-9_]+)/);
    if (twitchMatch) return { embedUrl: "https://player.twitch.tv/?channel=" + twitchMatch[1] + "&parent=" + location.hostname + "&playsinline=true", tipo: "embed" };
    // Facebook
    if (/(facebook\.com|fb\.watch)\//i.test(url)) return { embedUrl: "https://www.facebook.com/plugins/video.php?href=" + encodeURIComponent(url) + "&show_text=0&autoplay=1", tipo: "embed" };
    return { embedUrl: url, tipo: "embed" };
}

function iniciarLive() {
    if (!requireAdmin()) return;
    var url = document.getElementById("liveUrl").value.trim();
    var titulo = document.getElementById("liveTitulo").value.trim();
    if (!url) return showToastAviso("Cole o link da live.");

    var result = extrairEmbedUrl(url);
    var live = { url: result.embedUrl, titulo: titulo || "Transmissao ao Vivo", ativa: true, tipo: result.tipo };
    SupaDB.setItem("live", live);

    document.getElementById("liveUrl").value = "";
    document.getElementById("liveTitulo").value = "";
    atualizarLiveStatus();
    atualizarLiveNav();

    if (result.tipo === "redirect") showToastSave("Link do Instagram detectado. A live abrira em nova aba.");
    else showToastSave("Live iniciada! O botao AO VIVO aparecera no menu.");
}

function encerrarLive() {
    if (!requireAdmin()) return;
    SupaDB.removeItem("live");
    atualizarLiveStatus();
    atualizarLiveNav();
    showToastSave("Live encerrada.");
}

function atualizarLiveStatus() {
    var el = document.getElementById("liveStatus");
    if (!el) return;
    var live = getLive();
    if (live && live.ativa) {
        el.textContent = "LIVE ATIVA: " + live.titulo;
        el.style.color = "#c41e3a";
        el.style.fontWeight = "700";
    } else {
        el.textContent = "Nenhuma live ativa.";
        el.style.color = "#64748b";
        el.style.fontWeight = "400";
    }
}

function atualizarLiveNav() {
    var btn = document.getElementById("navLive");
    if (!btn) return;
    var live = getLive();
    btn.style.display = (live && live.ativa) ? "inline-flex" : "none";
}

function abrirLive(e) {
    if (e) e.preventDefault();
    var live = getLive();
    if (!live || !live.ativa) return;

    var container = document.getElementById("liveContainer");
    if (live.tipo === "redirect") {
        container.innerHTML =
            '<div class="empty-state" style="padding:40px 20px;">' +
                '<div class="empty-state-icon">&#128247;</div>' +
                '<div class="empty-state-text" style="margin-bottom:8px;font-weight:600;">Transmissao ao vivo no Instagram</div>' +
                '<p style="color:#64748b;font-size:0.9rem;margin-bottom:20px;">Por limitacao do Instagram, a live nao pode ser exibida dentro do portal. Clique abaixo para assistir direto no Instagram.</p>' +
                '<a href="' + esc(live.url) + '" target="_blank" rel="noopener" class="btn btn-primary" style="background:linear-gradient(135deg,#833ab4,#fd1d1d,#fcb045);color:#fff;text-decoration:none;display:inline-block;">Abrir no Instagram</a>' +
            '</div>';
    } else {
        var embedUrl = live.url;
        if (/player\.twitch\.tv/i.test(embedUrl)) {
            embedUrl += (embedUrl.includes('?') ? '&' : '?') + 'muted=1&autoplay=true';
        } else if (/youtube\.com\/embed/i.test(embedUrl)) {
            embedUrl += (embedUrl.includes('?') ? '&' : '?') + 'enablejsapi=1&origin=' + encodeURIComponent(location.origin);
        }
        container.innerHTML = '<iframe src="' + esc(embedUrl) + '" allowfullscreen allow="autoplay; fullscreen"></iframe>';
    }
    document.getElementById("liveTitle").textContent = live.titulo;
    document.getElementById("liveModal").classList.add("active");
}

function fecharLiveModal() {
    document.getElementById("liveModal").classList.remove("active");
    document.getElementById("liveContainer").innerHTML = "";
    var badge = document.querySelector(".live-badge");
    if (badge) badge.textContent = "AO VIVO";
}

function toggleFullscreenLive() {
    var el = document.getElementById("liveContainer");
    if (!el) return;
    var isFs = document.fullscreenElement || document.webkitFullscreenElement || document.msFullscreenElement;
    if (!isFs) {
        if (el.requestFullscreen) el.requestFullscreen();
        else if (el.webkitRequestFullscreen) el.webkitRequestFullscreen();
        else if (el.msRequestFullscreen) el.msRequestFullscreen();
        else showToastAviso("Seu navegador nao suporta tela cheia. Use o botao de tela cheia do proprio player.");
    } else {
        if (document.exitFullscreen) document.exitFullscreen();
        else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
        else if (document.msExitFullscreen) document.msExitFullscreen();
    }
}

// ===== PROGRAMACAO (REPRISES AGENDADAS) =====
function getProgramacao() { return getData("programacao"); }

function salvarProgramacao() {
    if (!requireAdmin()) return;
    var titulo = document.getElementById("progTitulo").value.trim();
    var url = document.getElementById("progUrl").value.trim();
    var data = document.getElementById("progData").value;
    var hora = document.getElementById("progHora").value;
    if (!titulo || !url || !data || !hora) return showToastAviso("Preencha todos os campos.");

    var duracao = parseInt(document.getElementById("progDuracao").value) || 60;

    var lista = getProgramacao();

    var editando = _editandoProgramacaoId;
    if (editando) {
        var idx = lista.findIndex(function (p) { return p.id === editando; });
        if (idx !== -1) {
            lista[idx] = { id: editando, titulo: titulo, url: url, data: data, hora: hora, duracao: duracao };
        }
        _editandoProgramacaoId = null;
        document.getElementById("btnSalvarProgramacao").textContent = "Agendar";
    } else {
        lista.push({
            id: gerarId(),
            titulo: titulo,
            url: url,
            data: data,
            hora: hora,
            duracao: duracao
        });
    }
    saveData("programacao", lista);

    document.getElementById("progTitulo").value = "";
    document.getElementById("progUrl").value = "";
    document.getElementById("progData").value = "";
    document.getElementById("progHora").value = "";
    renderAdminProgramacao();
    renderProgramacaoHome();
    showToastSave(editando ? "Programa atualizado!" : "Programacao agendada!");
}

var _editandoProgramacaoId = null;
var programacaoViewsContadas = {};

function contarViewProgramacao(progId) {
    if (programacaoViewsContadas[progId]) return;
    programacaoViewsContadas[progId] = true;
    delete SupaDB.getCache()["views"];
    SupaDB.getItem("views").then(function (freshViews) {
        if (!freshViews || Array.isArray(freshViews) || typeof freshViews !== "object") freshViews = {};
        var key = "prog_" + progId;
        freshViews[key] = (freshViews[key] || 0) + 1;
        setData("views", freshViews);
    });
}

function renderAdminProgramacao() {
    var container = document.getElementById("adminProgList");
    if (!container) return;
    var lista = getProgramacao();
    if (lista.length === 0) { container.innerHTML = "<p style='color:#8892a4;font-size:0.85rem;'>Nenhum programa agendado.</p>"; return; }
    lista.sort(function (a, b) { return a.data.localeCompare(b.data) || a.hora.localeCompare(b.hora); });
    container.innerHTML = "";
    lista.forEach(function (p) {
        var views = getViews("prog_" + p.id);
        container.innerHTML +=
            '<div style="padding:10px 14px;border:1px solid var(--cinza-200);border-radius:8px;margin-bottom:6px;display:flex;justify-content:space-between;align-items:center;">' +
                '<div style="flex:1;min-width:0;">' +
                    '<strong style="font-size:0.85rem;color:var(--azul-escuro);display:block;">' + esc(p.titulo) + '</strong>' +
                    '<span style="font-size:0.75rem;color:#94a3b8;">' + formatarDataCurtaStr(p.data) + " as " + p.hora + ' &middot; ' + views + ' views</span>' +
                '</div>' +
                '<div style="display:flex;gap:6px;flex-shrink:0;">' +
                    '<button class="btn btn-sm" onclick="editarProgramacao(\'' + p.id + '\')">Editar</button>' +
                    '<button class="btn btn-sm" onclick="deletarProgramacao(\'' + p.id + '\')">Excluir</button>' +
                '</div>' +
            '</div>';
    });
}

function editarProgramacao(id) {
    if (!requireAdmin()) return;
    var lista = getProgramacao();
    var p = lista.find(function (x) { return x.id === id; });
    if (!p) return;
    document.getElementById("progTitulo").value = p.titulo;
    document.getElementById("progUrl").value = p.url;
    document.getElementById("progData").value = p.data;
    document.getElementById("progHora").value = p.hora;
    document.getElementById("progDuracao").value = p.duracao || 60;

    _editandoProgramacaoId = id;
    document.getElementById("btnSalvarProgramacao").textContent = "Salvar Alteracoes";
    document.getElementById("progTitulo").scrollIntoView({ behavior: "smooth", block: "center" });
}

async function deletarProgramacao(id) {
    if (!requireAdmin()) return;
    if (!await showConfirm("Excluir este programa?")) return;
    var lista = getProgramacao().filter(function (p) { return p.id !== id; });
    saveData("programacao", lista);
    renderAdminProgramacao();
    renderProgramacaoHome();
}

var _progAtualRenderizado = null;

function fecharProgramacaoWidget() {
    var el = document.getElementById("programacaoHome");
    if (el) el.innerHTML = "";
    _progAtualRenderizado = null;
    sessionStorage.setItem("prog_fechado_" + (window._progAtualId || ""), "1");
}

function renderProgramacaoHome() {
    var container = document.getElementById("programacaoHome");
    if (!container) return;

    var live = getLive();
    if (live && live.ativa) { container.innerHTML = ""; _progAtualRenderizado = null; return; }

    var lista = getProgramacao();
    if (lista.length === 0) { container.innerHTML = ""; _progAtualRenderizado = null; return; }

    var agora = new Date();
    var hoje = agora.toISOString().split("T")[0];

    lista.sort(function (a, b) { return a.data.localeCompare(b.data) || a.hora.localeCompare(b.hora); });

    var atual = null;
    var futuros = [];

    lista.forEach(function (p) {
        if (p.data < hoje) return;
        if (p.data === hoje) {
            var minAte = difMinutos(p.data, p.hora);
            var duracao = p.duracao || 60;
            if (minAte <= 0 && minAte > -duracao) {
                atual = p;
            } else if (minAte > 0 && !atual) {
                futuros.push(p);
            } else if (minAte > 0 && atual) {
                futuros.push(p);
            }
        } else if (p.data > hoje) {
            futuros.push(p);
        }
    });

    if (!atual && futuros.length === 0) { container.innerHTML = ""; _progAtualRenderizado = null; return; }

    // Se o mesmo programa ainda estiver no ar, não recria o iframe (preserva o player)
    if (_progAtualRenderizado && atual && _progAtualRenderizado === atual.id) {
        return;
    }

    _progAtualRenderizado = atual ? atual.id : null;

    var html = '<div class="programacao-widget">';

    // Item atual (no ar agora)
    if (atual) {
        var minutosAte = difMinutos(atual.data, atual.hora);
        var duracaoAtual = atual.duracao || 60;
        var tocando = minutosAte <= 0 && minutosAte > -duracaoAtual;
        var embedInfo = extrairEmbedUrl(atual.url);
        html += '<div class="prog-card ' + (tocando ? 'prog-tocando' : 'prog-proximo') + '">';
        if (tocando) {
            window._progAtualId = atual.id;
            if (sessionStorage.getItem("prog_fechado_" + atual.id)) { container.innerHTML = ""; _progAtualRenderizado = null; return; }
            contarViewProgramacao(atual.id);
            html += '<button class="prog-close" onclick="fecharProgramacaoWidget()" aria-label="Fechar" style="float:right;background:none;border:none;font-size:1.4rem;cursor:pointer;color:var(--cinza-400);line-height:1;">&times;</button>';
            html += '<div class="prog-badge tocando">&#9679; Tocando Agora</div>';
            if (embedInfo.tipo === "redirect") {
                html += '<div style="padding:20px;text-align:center;background:var(--cinza-50);border-radius:8px;margin:10px 0;">' +
                    '<p style="font-size:0.85rem;color:var(--cinza-600);margin-bottom:10px;">Conteudo do Instagram</p>' +
                    '<a href="' + esc(atual.url) + '" target="_blank" rel="noopener" class="btn btn-primary" style="background:linear-gradient(135deg,#833ab4,#fd1d1d,#fcb045);color:#fff;text-decoration:none;">Abrir no Instagram</a>' +
                '</div>';
            } else {
                html += '<iframe src="' + esc(embedInfo.embedUrl) + '" allowfullscreen allow="autoplay"></iframe>';
            }
        } else {
            html += '<div class="prog-badge proximo">&#9711; Proximo</div>';
            if (minutosAte > 0) html += '<div class="prog-contador">Em <strong>' + minutosAte + ' min</strong></div>';
        }
        html += '<div class="prog-info">' +
                '<strong class="prog-titulo">' + esc(atual.titulo) + '</strong>' +
                '<span class="prog-horario">' + formatarDataCurtaStr(atual.data) + " as " + atual.hora + '</span>' +
            '</div>';
        html += '</div>';
    }

    // Proximos (ate 3)
    if (futuros.length > 0) {
        html += '<div class="prog-section-label">Proximos Programas</div>';
        html += '<div class="prog-list">';
        futuros.slice(0, 3).forEach(function (p) {
            html += '<div class="prog-item">' +
                '<div class="prog-item-info">' +
                    '<strong>' + esc(p.titulo) + '</strong>' +
                    '<span>' + formatarDataCurtaStr(p.data) + " as " + p.hora + '</span>' +
                '</div>' +
            '</div>';
        });
        html += '</div>';
    }

    html += '</div>';
    container.innerHTML = html;
}

function difMinutos(data, hora) {
    var partes = hora.split(":");
    var alvo = new Date(data + "T" + hora + ":00");
    return Math.round((alvo - new Date()) / 60000);
}

function abrirProgramacao(id) {
    var lista = getProgramacao();
    var p = lista.find(function (x) { return x.id === id; });
    if (!p) return;

    var live = getLive();
    if (live && live.ativa) return;

    if (difMinutos(p.data, p.hora) > 0) {
        return showToastAviso("Este programa ainda nao comecou. Volte no horario agendado.");
    }

    contarViewProgramacao(p.id);

    var embedInfo = extrairEmbedUrl(p.url);

    var container = document.getElementById("liveContainer");
    if (!container) return;

    if (embedInfo.tipo === "redirect") {
        container.innerHTML =
            '<div class="empty-state" style="padding:40px 20px;">' +
                '<div class="empty-state-icon">&#128247;</div>' +
                '<div class="empty-state-text" style="margin-bottom:8px;font-weight:600;">' + esc(p.titulo) + '</div>' +
                '<p style="color:#64748b;font-size:0.9rem;margin-bottom:20px;">Este conteudo e do Instagram e nao pode ser exibido dentro do portal. Clique abaixo para assistir.</p>' +
                '<a href="' + esc(p.url) + '" target="_blank" rel="noopener" class="btn btn-primary" style="background:linear-gradient(135deg,#833ab4,#fd1d1d,#fcb045);color:#fff;text-decoration:none;display:inline-block;">Abrir no Instagram</a>' +
            '</div>';
} else {
        container.innerHTML = '<iframe src="' + esc(live.url) + '" allowfullscreen allow="autoplay; fullscreen; picture-in-picture"></iframe>';
    }

    document.getElementById("liveTitle").textContent = p.titulo;
    var badge = document.querySelector(".live-badge");
    if (badge) badge.textContent = "\u25B6 REPRISE";
    document.getElementById("liveModal").classList.add("active");
}

// ===== PATROCINADORES =====
function getPatrocinadores() { return getData("patrocinadores"); }

function salvarPatrocinador() {
    if (!requireAdmin()) return;
    var nome = document.getElementById("patroNome").value.trim();
    var logo = document.getElementById("patroLogo").value.trim();
    var site = document.getElementById("patroSite").value.trim();
    var plano = document.getElementById("patroPlano").value;
    if (!nome) return showToastAviso("Preencha o nome do patrocinador.");

    var lista = getPatrocinadores();
    lista.push({
        id: gerarId(),
        nome: nome,
        logo: logo,
        site: site,
        plano: plano,
        aprovado: false,
        data: new Date().toISOString().split("T")[0]
    });
    setData("patrocinadores", lista);

    document.getElementById("patroNome").value = "";
    document.getElementById("patroLogo").value = "";
    document.getElementById("patroSite").value = "";

    renderAdminPatrocinadores();
    renderPatrocinadoresPublico();
    showToastSave("Patrocinador cadastrado! Aprove para que apareca no site.");
}

function aprovarPatrocinador(id) {
    if (!requireAdmin()) return;
    var lista = getPatrocinadores();
    var p = lista.find(function (x) { return x.id === id; });
    if (p) {
        p.aprovado = !p.aprovado;
        setData("patrocinadores", lista);
        renderAdminPatrocinadores();
        renderPatrocinadoresPublico();
    }
}

async function deletarPatrocinador(id) {
    if (!requireAdmin()) return;
    if (!await showConfirm("Excluir este patrocinador?")) return;
    var lista = getPatrocinadores().filter(function (p) { return p.id !== id; });
    setData("patrocinadores", lista);
    renderAdminPatrocinadores();
    renderPatrocinadoresPublico();
}

function renderAdminPatrocinadores() {
    var lista = getPatrocinadores();
    var container = document.getElementById("adminPatroList");
    if (!container) return;
    container.innerHTML = "";

    if (lista.length === 0) {
        container.innerHTML = '<p style="color:#94a3b8;font-size:0.85rem;">Nenhum patrocinador cadastrado.</p>';
        return;
    }

    // Ordenar: ouro primeiro, depois prata, bronze
    var ordem = { ouro: 0, prata: 1, bronze: 2 };
    lista.sort(function (a, b) { return (ordem[a.plano] || 9) - (ordem[b.plano] || 9); });

    lista.forEach(function (p) {
        var logoHtml = p.logo ? '<img src="' + esc(p.logo) + '" alt="' + esc(p.nome) + '" loading="lazy">' : '<div style="width:50px;height:35px;background:#e2e8f0;border-radius:4px;display:flex;align-items:center;justify-content:center;font-size:0.7rem;color:#94a3b8;">LOGO</div>';
        var statusClass = p.aprovado ? "aprovado" : "pendente";
        var statusText = p.aprovado ? "Aprovado" : "Pendente";
        var aprovarText = p.aprovado ? "Desaprovar" : "Aprovar";

        container.innerHTML +=
            '<div class="admin-patro-item">' +
                logoHtml +
                '<div class="admin-patro-info">' +
                    '<strong>' + esc(p.nome) + '</strong>' +
                    '<small>' + esc(p.plano).toUpperCase() + ' | ' + formatarData(p.data) + '</small>' +
                '</div>' +
                '<span class="admin-patro-status ' + statusClass + '">' + statusText + '</span>' +
                '<div class="admin-patro-actions">' +
                    '<button class="btn-aprovar" onclick="aprovarPatrocinador(\'' + p.id + '\')">' + aprovarText + '</button>' +
                    '<button class="btn-excluir" onclick="deletarPatrocinador(\'' + p.id + '\')">Excluir</button>' +
                '</div>' +
            '</div>';
    });
}

function renderPatrocinadoresPublico() {
    var lista = getPatrocinadores().filter(function (p) { return p.aprovado; });
    var grid = document.getElementById("sponsorsGrid");
    var bar = document.getElementById("sponsorsBar");
    if (!grid || !bar) return;
    grid.innerHTML = "";

    // Esconder faixa se nao tem patrocinadores aprovados
    if (lista.length === 0) {
        bar.style.display = "none";
        return;
    }
    bar.style.display = "block";

    // Ordenar: ouro primeiro
    var ordem = { ouro: 0, prata: 1, bronze: 2 };
    lista.sort(function (a, b) { return (ordem[a.plano] || 9) - (ordem[b.plano] || 9); });

    lista.forEach(function (p) {
        var href = p.site ? p.site : "#";
        var target = p.site ? ' target="_blank" rel="noopener"' : '';
        var logoHtml = p.logo
            ? '<img class="sponsor-logo" src="' + esc(p.logo) + '" alt="' + esc(p.nome) + '" loading="lazy">'
            : '<span style="font-size:1.5rem;font-weight:800;color:var(--azul-medio);">' + esc(p.nome.substring(0, 3).toUpperCase()) + '</span>';

        grid.innerHTML +=
            '<a href="' + esc(href) + '"' + target + ' class="sponsor-item ' + esc(p.plano) + '">' +
                logoHtml +
                '<span class="sponsor-name">' + esc(p.nome) + '</span>' +
            '</a>';
    });
}

// ===== DASHBOARD EDITORIAL =====
function renderEditorialDashboard() {
    var el = document.getElementById("editorialDashboard");
    if (!el) return;
    var noticias = getData("noticias");
    var pautas = getData("pautas");
    var hoje = new Date().toISOString().split("T")[0];
    var publicadas = noticias.filter(function (n) {
        var st = n.status || (n.rascunho ? "rascunho" : "publicada");
        return st === "publicada" || (st === "agendada" && n.dataAgendada && n.dataAgendada <= hoje);
    }).length;
    var rascunhos = noticias.filter(function (n) { var st = n.status || "publicada"; return st === "rascunho" || n.rascunho; }).length;
    var agendadas = noticias.filter(function (n) { return n.dataAgendada && n.dataAgendada > hoje; }).length;
    var revisao = noticias.filter(function (n) { var st = n.status || ""; return st === "revisao"; }).length;
    var pautasAbertas = pautas.filter(function (p) { return p.status !== "concluida"; }).length;
    el.innerHTML =
        '<div class="editorial-stats">' +
            '<div class="editorial-stat highlight"><div class="editorial-stat-value">' + publicadas + '</div><div class="editorial-stat-label">Publicadas</div></div>' +
            '<div class="editorial-stat"><div class="editorial-stat-value">' + rascunhos + '</div><div class="editorial-stat-label">Rascunhos</div></div>' +
            '<div class="editorial-stat"><div class="editorial-stat-value">' + revisao + '</div><div class="editorial-stat-label">Em revisao</div></div>' +
            '<div class="editorial-stat"><div class="editorial-stat-value">' + agendadas + '</div><div class="editorial-stat-label">Agendadas</div></div>' +
            '<div class="editorial-stat"><div class="editorial-stat-value">' + pautasAbertas + '</div><div class="editorial-stat-label">Pautas Abertas</div></div>' +
        '</div>';
}

// ===== ADMIN NEWS LIST =====
var _filtroAdminNews = "todas";
var _buscaAdminNews = "";

function filtrarAdminNews(cat) {
    _filtroAdminNews = cat;
    renderAdminNewsList();
}

function buscarAdminNews() {
    var input = document.getElementById("adminNewsSearch");
    _buscaAdminNews = input ? input.value.trim().toLowerCase() : "";
    renderAdminNewsList();
}

function filtrarAdminPainel() {
    var input = document.getElementById("adminSearchInput");
    var termo = input ? input.value.trim().toLowerCase() : "";
    var panels = document.querySelectorAll("#secao-sobre .card-panel.admin-only");
    panels.forEach(function (p) {
        var texto = p.textContent.toLowerCase();
        var match = !termo || texto.indexOf(termo) !== -1;
        if (match) {
            p.style.removeProperty("display");
        } else {
            p.style.setProperty("display", "none", "important");
        }
    });
}

function renderAdminNewsList() {
    var container = document.getElementById("adminNewsList");
    if (!container) return;
    var noticias = getData("noticias").slice().sort(function (a, b) { return b.data.localeCompare(a.data); });
    var hoje = new Date().toISOString().split("T")[0];

    if (_filtroAdminNews !== "todas") {
        noticias = noticias.filter(function (n) { return n.categoria === _filtroAdminNews; });
    }
    if (_buscaAdminNews) {
        noticias = noticias.filter(function (n) {
            return (n.titulo || "").toLowerCase().indexOf(_buscaAdminNews) !== -1 ||
                   (n.corpo || "").toLowerCase().indexOf(_buscaAdminNews) !== -1;
        });
    }
    if (!noticias.length) {
        container.innerHTML = "<p style='color:#8892a4;font-size:0.85rem;'>Nenhuma noticia encontrada.</p>";
        return;
    }
    container.innerHTML = "";
    noticias.forEach(function (n) {
        var st = n.status || (n.rascunho ? "rascunho" : "publicada");
        var status = st;
        var statusLabel = st === "publicada" ? "Publicada" : (st === "revisao" ? "Em revisao" : (st === "agendada" ? "Agendada" : "Rascunho"));
        var thumb = n.imagem ? '<img class="admin-news-thumb" src="' + esc(n.imagem) + '" alt="">' : '<div class="admin-news-thumb" style="background:var(--cinza-100);border-radius:4px;"></div>';
        container.innerHTML +=
            '<div class="admin-news-item">' +
                thumb +
                '<div class="admin-news-info">' +
                    '<div class="admin-news-title">' + esc(n.titulo || "(sem titulo)") + '</div>' +
                    '<div class="admin-news-meta">' + formatarData(n.data) + ' &middot; <span class="admin-news-badge ' + status + '">' + statusLabel + '</span></div>' +
                '</div>' +
                '<div class="admin-news-actions">' +
                    '<button onclick="editarNoticia(\'' + n.id + '\')" title="Editar">Editar</button>' +
                    '<button onclick="abrirPreview(\'' + n.id + '\')" title="Pre-visualizar">Preview</button>' +
                '</div>' +
            '</div>';
    });
}

// ===== CALENDARIO EDITORIAL =====
var _calEditorialDate = new Date();

function navegarCalendario(delta) {
    _calEditorialDate.setMonth(_calEditorialDate.getMonth() + delta);
    renderCalendarioEditorial();
}

function renderCalendarioEditorial() {
    var container = document.getElementById("calendarioGrid");
    if (!container) return;
    var ano = _calEditorialDate.getFullYear();
    var mes = _calEditorialDate.getMonth();
    var hoje = new Date().toISOString().split("T")[0];
    var primeiro = new Date(ano, mes, 1);
    var ultimo = new Date(ano, mes + 1, 0);
    var inicioSemana = primeiro.getDay();
    var diasNoMes = ultimo.getDate();
    var nomeMeses = ["Janeiro", "Fevereiro", "Marco", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];

    var itemsByDate = {};
    function addItem(dateStr, item) {
        if (!dateStr) return;
        if (!itemsByDate[dateStr]) itemsByDate[dateStr] = [];
        itemsByDate[dateStr].push(item);
    }

    getData("noticias").forEach(function (n) {
        var d = n.dataAgendada || n.data;
        if (!d) return;
        var st = n.rascunho ? "rascunho" : (n.dataAgendada ? "agendada" : "publicada");
        addItem(d, { tipo: "noticia", subtipo: st, titulo: n.titulo, id: n.id });
    });
    getData("pautas").forEach(function (p) {
        if (!p.prazo) return;
        addItem(p.prazo, { tipo: "pauta", subtipo: p.status, titulo: p.titulo, id: p.id });
    });
    getData("jogos").forEach(function (j) {
        if (!j.data) return;
        addItem(j.data, { tipo: "jogo", titulo: (j.timeCasa || "") + (j.timeFora ? " x " + j.timeFora : ""), id: j.id, hora: j.hora });
    });
    getData("eventos").forEach(function (ev) {
        if (!ev.data) return;
        addItem(ev.data, { tipo: "evento", titulo: ev.nome, id: ev.id });
    });
    getData("monitor_pautas").forEach(function (mp) {
        if (!mp.dataEvento) return;
        addItem(mp.dataEvento, { tipo: "monitor", subtipo: mp.status, titulo: mp.titulo || (mp.times || ""), id: mp.id });
    });

    var html = '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">' +
        '<button class="btn btn-sm" onclick="navegarCalendario(-1)">&larr; ' + nomeMeses[mes === 0 ? 11 : mes - 1].substring(0, 3) + '</button>' +
        '<strong style="font-size:1rem;">' + nomeMeses[mes] + ' ' + ano + '</strong>' +
        '<button class="btn btn-sm" onclick="navegarCalendario(1)">' + nomeMeses[(mes + 1) % 12].substring(0, 3) + ' &rarr;</button>' +
    '</div>';

    html += '<div style="display:flex;gap:12px;margin-bottom:12px;font-size:0.7rem;flex-wrap:wrap;">' +
        '<span style="display:flex;align-items:center;gap:4px;"><span class="cal-dot" style="background:#1a3f7a;"></span> Noticia</span>' +
        '<span style="display:flex;align-items:center;gap:4px;"><span class="cal-dot" style="background:#d4a017;"></span> Pauta</span>' +
        '<span style="display:flex;align-items:center;gap:4px;"><span class="cal-dot" style="background:#16a34a;"></span> Jogo</span>' +
        '<span style="display:flex;align-items:center;gap:4px;"><span class="cal-dot" style="background:#8b5cf6;"></span> Evento</span>' +
        '<span style="display:flex;align-items:center;gap:4px;"><span class="cal-dot" style="background:#e11d48;"></span> Pauta (monitor)</span>' +
    '</div>';

    html += '<div class="cal-grid">';
    ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sab"].forEach(function (d) {
        html += '<div class="cal-header">' + d + '</div>';
    });
    for (var i = 0; i < inicioSemana; i++) {
        html += '<div class="cal-day other-month"></div>';
    }
    for (var dia = 1; dia <= diasNoMes; dia++) {
        var dateStr = ano + "-" + String(mes + 1).padStart(2, "0") + "-" + String(dia).padStart(2, "0");
        var classes = "cal-day";
        if (dateStr === hoje) classes += " today";
        html += '<div class="' + classes + '" onclick="abrirDetalheCalendario(\'' + dateStr + '\')">';
        html += '<div class="cal-day-num">' + dia + '</div>';
        if (itemsByDate[dateStr]) {
            html += '<div class="cal-day-items">';
            itemsByDate[dateStr].forEach(function (item) {
                var cor = item.tipo === "noticia" ? "#1a3f7a" : item.tipo === "pauta" ? "#d4a017" : item.tipo === "jogo" ? "#16a34a" : item.tipo === "evento" ? "#8b5cf6" : "#e11d48";
                html += '<span class="cal-dot" style="background:' + cor + ';" title="' + esc(item.titulo) + '"></span>';
            });
            html += '</div>';
        }
        html += '</div>';
    }
    html += '</div>';

    container.innerHTML = html;
    document.getElementById("calendarioDetalhe").style.display = "none";
}

function abrirDetalheCalendario(dateStr) {
    var container = document.getElementById("calendarioDetalhe");
    if (!container) return;
    if (container.getAttribute("data-date") === dateStr && container.style.display !== "none") {
        container.style.display = "none";
        return;
    }

    var items = [];
    getData("noticias").forEach(function (n) {
        var d = n.dataAgendada || n.data;
        if (d === dateStr) items.push({ tipo: "noticia", subtipo: n.rascunho ? "Rascunho" : (n.dataAgendada ? "Agendada" : "Publicada"), titulo: n.titulo, id: n.id, cor: "#1a3f7a", acao: "abrirPreview('" + n.id + "')" });
    });
    getData("pautas").forEach(function (p) {
        if (p.prazo === dateStr) items.push({ tipo: "pauta", subtipo: (p.status || "nova"), titulo: p.titulo, id: p.id, cor: "#d4a017", acao: "editarPauta('" + p.id + "')" });
    });
    getData("jogos").forEach(function (j) {
        if (j.data === dateStr) items.push({ tipo: "jogo", subtipo: j.hora || "", titulo: (j.timeCasa || "") + (j.timeFora ? " x " + j.timeFora : ""), id: j.id, cor: "#16a34a", acao: "editarJogo('" + j.id + "')" });
    });
    getData("eventos").forEach(function (ev) {
        if (ev.data === dateStr) items.push({ tipo: "evento", subtipo: "", titulo: ev.nome || "", id: ev.id, cor: "#8b5cf6", acao: "" });
    });
    getData("monitor_pautas").forEach(function (mp) {
        if (mp.dataEvento === dateStr) items.push({ tipo: "monitor", subtipo: mp.status || "", titulo: mp.titulo || (mp.times || ""), id: mp.id, cor: "#e11d48", acao: "" });
    });

    if (items.length === 0) {
        container.style.display = "none";
        return showToastAviso("Nenhum item neste dia.");
    }

    var dataFmt = dateStr.split("-").reverse().join("/");
    var html = '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">' +
        '<strong style="font-size:0.95rem;">' + dataFmt + '</strong>' +
        '<button class="btn btn-sm" onclick="document.getElementById(\'calendarioDetalhe\').style.display=\'none\'">Fechar</button>' +
    '</div>';

    items.forEach(function (item) {
        var desc = item.tipo.charAt(0).toUpperCase() + item.tipo.slice(1);
        if (item.subtipo) desc += " · " + item.subtipo.charAt(0).toUpperCase() + item.subtipo.slice(1);
        html += '<div class="cal-det-item"' + (item.acao ? ' onclick="' + item.acao + '"' : '') + '>' +
            '<span class="cal-det-dot" style="background:' + item.cor + ';"></span>' +
            '<div class="cal-det-info">' +
            '<div class="cal-det-titulo">' + esc(item.titulo) + '</div>' +
            '<div class="cal-det-tipo">' + desc + '</div>' +
            '</div>' +
        '</div>';
    });

    container.innerHTML = html;
    container.setAttribute("data-date", dateStr);
    container.style.display = "block";
}

// ===== PREVIEW MODAL =====
var _previewNoticiaId = null;

function abrirPreview(id) {
    var noticias = getData("noticias");
    var n = noticias.find(function (x) { return x.id === id; });
    if (!n) return showToastAviso("Noticia nao encontrada.");
    _previewNoticiaId = id;

    var html = '<div class="preview-card">';
    if (n.imagem) html += '<img class="preview-card-img" src="' + esc(n.imagem) + '" alt="">';
    html += '<div class="preview-card-body">';
    html += '<span class="preview-card-cat">' + esc(n.categoria) + '</span>';
    html += '<div class="preview-card-title">' + esc(n.titulo) + '</div>';
    html += '<div class="preview-card-text">' + n.corpo + '</div>';
    html += '<div style="margin-top:12px;font-size:0.78rem;color:var(--cinza-400);">' + formatarData(n.data) + (n.cidade ? " &middot; " + esc(n.cidade.replace("-", " ").replace(/\b\w/g, function (l) { return l.toUpperCase(); })) : "") + '</div>';
    html += '</div></div>';

    document.getElementById("previewContent").innerHTML = html;
    document.getElementById("previewModal").classList.add("active");
}

function fecharPreview() {
    document.getElementById("previewModal").classList.remove("active");
    _previewNoticiaId = null;
}

function exportarCardNoticia() {
    var id = _previewNoticiaId;
    if (!id) return showToastAviso("Nenhuma noticia em pre-visualizacao.");
    var noticias = getData("noticias");
    var n = noticias.find(function (x) { return x.id === id; });
    if (!n) return showToastAviso("Noticia nao encontrada.");

    // Load html2canvas on demand
    if (typeof html2canvas === "undefined") {
        showToastAviso("Carregando biblioteca de exportacao...");
        var script = document.createElement("script");
        script.src = "https://cdn.jsdelivr.net/npm/html2canvas@1.4.1/dist/html2canvas.min.js";
        script.onload = function () { _doExportCard(n); };
        document.head.appendChild(script);
    } else {
        _doExportCard(n);
    }
}

function _doExportCard(n) {
    var div = document.createElement("div");
    div.style.cssText = "width:600px;padding:24px;background:#fff;font-family:Arial,sans-serif;";
    var inner = '<div style="border:1px solid #e0e0e0;border-radius:12px;overflow:hidden;">';
    if (n.imagem) inner += '<img src="' + esc(n.imagem) + '" style="width:100%;height:auto;max-height:300px;object-fit:contain;display:block;">';
    inner += '<div style="padding:20px;">';
    inner += '<span style="display:inline-block;background:#d4a747;color:#0a1f2e;padding:2px 10px;border-radius:4px;font-size:11px;font-weight:700;text-transform:uppercase;margin-bottom:8px;">' + esc(n.categoria) + '</span>';
    inner += '<h2 style="margin:0 0 12px 0;font-size:22px;color:#0a1f2e;">' + esc(n.titulo) + '</h2>';
    inner += '<div style="font-size:14px;color:#555;line-height:1.7;">' + n.corpo + '</div>';
    inner += '<div style="margin-top:12px;font-size:12px;color:#999;">' + formatarData(n.data) + '</div>';
    inner += '<div style="margin-top:16px;padding-top:12px;border-top:1px solid #eee;font-size:11px;color:#aaa;text-align:center;">Esporte Sao Pedro &mdash; esportesaopedro.com</div>';
    inner += '</div></div>';
    div.innerHTML = inner;
    document.body.appendChild(div);

    showLoading();
    html2canvas(div, { scale: 2, useCORS: true, allowTaint: false }).then(function (canvas) {
        var link = document.createElement("a");
        link.download = "card-" + n.id + ".png";
        link.href = canvas.toDataURL("image/png");
        link.click();
        document.body.removeChild(div);
        hideLoading();
        showToastSave("Card exportado!");
    }).catch(function () {
        document.body.removeChild(div);
        hideLoading();
        showToastErro("Erro ao exportar. Tente novamente.");
    });
}

// ===== DASHBOARD FINANCEIRO =====
function getProdutosFinanceiros() { return getData("financeiro"); }

function renderAdminFinanceiro() {
    var lista = getProdutosFinanceiros();
    var container = document.getElementById("adminFinList");
    var resumo = document.getElementById("finResumo");
    if (!container) return;

    var total = 0;
    var tipos = {};

    container.innerHTML = "";
    if (lista.length === 0) {
        container.innerHTML = '<p style="color:#94a3b8;font-size:0.85rem;">Nenhum produto cadastrado. Crie o primeiro acima.</p>';
        if (resumo) resumo.innerHTML = "";
        return;
    }

    lista.forEach(function (p) {
        total += parseFloat(p.valor) || 0;
        var t = p.tipo || "outro";
        tipos[t] = (tipos[t] || 0) + 1;

        var tipoLabel = t.charAt(0).toUpperCase() + t.slice(1).replace(/-/g, " ");
        var valorFormat = "R$ " + ((parseFloat(p.valor) || 0).toFixed(2).replace(".", ","));

        container.innerHTML +=
            '<div class="fin-item">' +
                '<span class="fin-item-tipo tipo-' + esc(t) + '">' + esc(tipoLabel) + '</span>' +
                '<div class="fin-item-info">' +
                    '<strong>' + esc(p.nome) + '</strong>' +
                    '<small>' + esc(p.descricao || "") + (p.metricas ? " &middot; " + esc(p.metricas) : "") + '</small>' +
                '</div>' +
                '<div class="fin-item-valor">' + valorFormat + '</div>' +
                '<div class="fin-item-actions">' +
                    '<button class="btn-editar" onclick="editarProdutoFinanceiro(\'' + p.id + '\')">Editar</button>' +
                    '<button class="btn-excluir" onclick="deletarProdutoFinanceiro(\'' + p.id + '\')">Excluir</button>' +
                '</div>' +
            '</div>';
    });

    if (resumo) {
        var qtdTipos = Object.keys(tipos).length;
        resumo.innerHTML =
            '<div class="fin-resumo-item">' +
                '<span class="fin-resumo-label">Total de Produtos</span>' +
                '<span class="fin-resumo-valor">' + lista.length + '</span>' +
            '</div>' +
            '<div class="fin-resumo-item">' +
                '<span class="fin-resumo-label">Tipos</span>' +
                '<span class="fin-resumo-valor">' + qtdTipos + '</span>' +
            '</div>' +
            '<div class="fin-resumo-item">' +
                '<span class="fin-resumo-label">Valor Total</span>' +
                '<span class="fin-resumo-valor total-positivo">R$ ' + (total.toFixed(2).replace(".", ",")) + '</span>' +
            '</div>';
    }
}

function salvarProdutoFinanceiro() {
    if (!requireAdmin()) return;
    var id = document.getElementById("finEditId");
    var nome = document.getElementById("finNome").value.trim();
    var tipo = document.getElementById("finTipo").value;
    var descricao = document.getElementById("finDescricao").value.trim();
    var metricas = document.getElementById("finMetricas").value.trim();
    var valor = parseFloat(document.getElementById("finValor").value) || 0;

    if (!nome) return showToastAviso("Preencha o nome do produto.");
    if (valor <= 0) return showToastAviso("Defina um valor valido (maior que zero).");

    var editando = id && id.value;
    var lista = getProdutosFinanceiros();

    if (editando) {
        var p = lista.find(function (x) { return x.id === id.value; });
        if (p) {
            p.nome = nome;
            p.tipo = tipo;
            p.descricao = descricao;
            p.metricas = metricas;
            p.valor = valor;
        }
        id.value = "";
        document.getElementById("finCancelarBtn").style.display = "none";
        document.getElementById("finFormTitle").textContent = "Novo Produto / Espaco";
    } else {
        lista.push({
            id: gerarId(),
            nome: nome,
            tipo: tipo,
            descricao: descricao,
            metricas: metricas,
            valor: valor,
            data: new Date().toISOString().split("T")[0]
        });
    }

    setData("financeiro", lista);

    document.getElementById("finNome").value = "";
    document.getElementById("finTipo").value = "banner";
    document.getElementById("finDescricao").value = "";
    document.getElementById("finMetricas").value = "";
    document.getElementById("finValor").value = "";

    renderAdminFinanceiro();
    renderCalculadoraFinanceira();
    showToastSave(editando ? "Produto atualizado!" : "Produto cadastrado!");
}

function editarProdutoFinanceiro(id) {
    if (!requireAdmin()) return;
    var lista = getProdutosFinanceiros();
    var p = lista.find(function (x) { return x.id === id; });
    if (!p) return;

    document.getElementById("finEditId").value = p.id;
    document.getElementById("finNome").value = p.nome || "";
    document.getElementById("finTipo").value = p.tipo || "banner";
    document.getElementById("finDescricao").value = p.descricao || "";
    document.getElementById("finMetricas").value = p.metricas || "";
    document.getElementById("finValor").value = p.valor || "";

    document.getElementById("finCancelarBtn").style.display = "inline-block";
    document.getElementById("finFormTitle").textContent = "Editando Produto";

    window.scrollTo({ top: document.getElementById("finNome").offsetTop - 120, behavior: "smooth" });
    document.getElementById("finNome").focus();
}

function limparFormFinanceiro() {
    document.getElementById("finEditId").value = "";
    document.getElementById("finNome").value = "";
    document.getElementById("finTipo").value = "banner";
    document.getElementById("finDescricao").value = "";
    document.getElementById("finMetricas").value = "";
    document.getElementById("finValor").value = "";
    document.getElementById("finCancelarBtn").style.display = "none";
    document.getElementById("finFormTitle").textContent = "Novo Produto / Espaco";
}

async function deletarProdutoFinanceiro(id) {
    if (!requireAdmin()) return;
    if (!await showConfirm("Excluir este produto financeiro?")) return;
    var lista = getProdutosFinanceiros().filter(function (p) { return p.id !== id; });
    setData("financeiro", lista);
    renderAdminFinanceiro();
    renderCalculadoraFinanceira();
    showToastSave("Produto excluido.");
}

// ===== CALCULADORA DE VENDAS / ORCAMENTOS =====
var _filtroOrcamento = "todos";
var _editandoOrcamentoId = null;

function filtrarOrcamentos(filtro, btn) {
    _filtroOrcamento = filtro;
    document.querySelectorAll("#finOrcFiltros .chip").forEach(function (c) { c.classList.remove("active"); });
    if (btn) btn.classList.add("active");
    renderOrcamentos();
}

function renderCalculadoraFinanceira() {
    var produtos = getProdutosFinanceiros();
    var container = document.getElementById("finCalcProdutos");
    if (!container) return;

    container.innerHTML = "";

    if (produtos.length === 0) {
        container.innerHTML = '<div class="fin-calc-vazio">Cadastre produtos no painel acima para usar a calculadora.</div>';
        return;
    }

    // Carregar selecao salva na sessao (se houver)
    var selecaoSalva = sessionStorage.getItem("esp_fin_calc_selecao");
    var selecao = {};
    if (selecaoSalva) {
        try { selecao = JSON.parse(selecaoSalva); } catch (e) {}
    }

    produtos.forEach(function (p) {
        var checked = selecao[p.id] ? "checked" : "";
        var qtd = selecao[p.id] || 1;
        var valorFormat = "R$ " + ((parseFloat(p.valor) || 0).toFixed(2).replace(".", ","));
        var tipoLabel = (p.tipo || "outro").charAt(0).toUpperCase() + (p.tipo || "outro").slice(1).replace(/-/g, " ");

        container.innerHTML +=
            '<div class="fin-calc-produto">' +
                '<input type="checkbox" id="finCalc_' + esc(p.id) + '" ' + checked + ' onchange="recalcularOrcamento()" data-produto-id="' + esc(p.id) + '">' +
                '<div class="fin-calc-produto-info">' +
                    '<strong>' + esc(p.nome) + '</strong>' +
                    '<small>' + esc(tipoLabel) + (p.metricas ? " &middot; " + esc(p.metricas) : "") + '</small>' +
                '</div>' +
                '<input type="number" class="fin-calc-produto-qtd" id="finCalcQtd_' + esc(p.id) + '" value="' + qtd + '" min="1" onchange="recalcularOrcamento()" style="' + (checked ? "" : "display:none") + '">' +
                '<div class="fin-calc-produto-valor" id="finCalcValor_' + esc(p.id) + '" data-valor="' + (parseFloat(p.valor) || 0) + '">' + valorFormat + '</div>' +
            '</div>';
    });

    recalcularOrcamento();
}

function recalcularOrcamento() {
    var checkboxes = document.querySelectorAll("#finCalcProdutos input[type='checkbox']");
    var total = 0;
    var selecao = {};

    checkboxes.forEach(function (cb) {
        var id = cb.getAttribute("data-produto-id");
        var qtdInput = document.getElementById("finCalcQtd_" + id);
        var valorEl = document.getElementById("finCalcValor_" + id);

        if (cb.checked && id) {
            var qtd = parseInt(qtdInput ? qtdInput.value : 1) || 1;
            var valorUnit = parseFloat(valorEl ? valorEl.getAttribute("data-valor") : 0) || 0;
            var subtotal = qtd * valorUnit;
            total += subtotal;

            if (valorEl) {
                valorEl.textContent = "R$ " + (subtotal.toFixed(2).replace(".", ","));
            }
            if (qtdInput) qtdInput.style.display = "inline-block";
            selecao[id] = qtd;
        } else {
            if (qtdInput) qtdInput.style.display = "none";
            if (valorEl && id) {
                var vu = parseFloat(valorEl.getAttribute("data-valor")) || 0;
                valorEl.textContent = "R$ " + (vu.toFixed(2).replace(".", ","));
            }
        }
    });

    document.getElementById("finCalcTotalValue").textContent = "R$ " + (total.toFixed(2).replace(".", ","));

    // Salvar selecao na sessao
    try { sessionStorage.setItem("esp_fin_calc_selecao", JSON.stringify(selecao)); } catch (e) {}
}

function limparCalculadora() {
    document.querySelectorAll("#finCalcProdutos input[type='checkbox']").forEach(function (cb) { cb.checked = false; });
    document.querySelectorAll("#finCalcProdutos .fin-calc-produto-qtd").forEach(function (qtd) {
        qtd.value = 1;
        qtd.style.display = "none";
    });
    document.getElementById("finCalcCliente").value = "";
    document.getElementById("finCalcObs").value = "";
    try { sessionStorage.removeItem("esp_fin_calc_selecao"); } catch (e) {}
    recalcularOrcamento();
}

function salvarOrcamento() {
    if (!requireAdmin()) return;
    var checkboxes = document.querySelectorAll("#finCalcProdutos input[type='checkbox']:checked");
    if (checkboxes.length === 0) return showToastAviso("Selecione ao menos um produto.");

    var itens = [];
    var total = 0;

    checkboxes.forEach(function (cb) {
        var id = cb.getAttribute("data-produto-id");
        if (!id) return;
        var qtd = parseInt(document.getElementById("finCalcQtd_" + id).value) || 1;
        // Buscar dados do produto original
        var produtos = getProdutosFinanceiros();
        var p = produtos.find(function (x) { return x.id === id; });
        if (!p) return;
        var subtotal = qtd * (parseFloat(p.valor) || 0);
        total += subtotal;
        itens.push({
            produtoId: id,
            nome: p.nome,
            tipo: p.tipo,
            descricao: p.descricao,
            metricas: p.metricas,
            valorUnitario: parseFloat(p.valor) || 0,
            quantidade: qtd,
            subtotal: subtotal
        });
    });

    if (itens.length === 0) return showToastAviso("Nenhum item valido selecionado.");

    var cliente = document.getElementById("finCalcCliente").value.trim() || "Sem nome";
    var obs = document.getElementById("finCalcObs").value.trim();

    var orcamentos = getOrcamentos();

    if (_editandoOrcamentoId) {
        var idx = orcamentos.findIndex(function (o) { return o.id === _editandoOrcamentoId; });
        if (idx !== -1) {
            orcamentos[idx].cliente = cliente;
            orcamentos[idx].observacoes = obs;
            orcamentos[idx].itens = itens;
            orcamentos[idx].total = total;
        }
        _editandoOrcamentoId = null;
        document.getElementById("finCalcSalvarBtn").textContent = "Salvar Orcamento";
        var cancelBtn = document.getElementById("finCalcCancelarEditBtn");
        if (cancelBtn) cancelBtn.style.display = "none";
        showToastSave("Orcamento atualizado!");
    } else {
        orcamentos.push({
            id: gerarId(),
            data: new Date().toISOString().split("T")[0],
            cliente: cliente,
            observacoes: obs,
            itens: itens,
            total: total,
            status: "orcamento"
        });
        showToastSave("Orcamento salvo para \"" + cliente + "\"!");
    }

    setData("financeiro_orcamentos", orcamentos);
    limparCalculadora();
    renderOrcamentos();
    renderCalculadoraFinanceira();
}

function getOrcamentos() { return getData("financeiro_orcamentos"); }

function renderOrcamentos() {
    var lista = getOrcamentos();
    var container = document.getElementById("adminOrcamentosList");
    var resumo = document.getElementById("finOrcResumo");
    if (!container) return;

    if (_filtroOrcamento !== "todos") {
        lista = lista.filter(function (o) { return o.status === _filtroOrcamento; });
    }

    lista.sort(function (a, b) { return b.data.localeCompare(a.data); });

    container.innerHTML = "";
    if (lista.length === 0) {
        container.innerHTML = '<p style="color:#94a3b8;font-size:0.85rem;">Nenhum orcamento encontrado.</p>';
        if (resumo) resumo.innerHTML = "";
        return;
    }

    // Resumo
    if (resumo) {
        var todos = getOrcamentos();
        var totalOrcamentos = todos.length;
        var totalVendidos = todos.filter(function (o) { return o.status === "vendido"; }).length;
        var somaVendidos = todos.filter(function (o) { return o.status === "vendido"; }).reduce(function (acc, o) { return acc + (parseFloat(o.total) || 0); }, 0);
        resumo.innerHTML =
            '<div class="fin-orc-resumo-item">' +
                '<span class="fin-orc-resumo-label">Total Orcamentos</span>' +
                '<span class="fin-orc-resumo-valor">' + totalOrcamentos + '</span>' +
            '</div>' +
            '<div class="fin-orc-resumo-item">' +
                '<span class="fin-orc-resumo-label">Vendidos</span>' +
                '<span class="fin-orc-resumo-valor verde">' + totalVendidos + '</span>' +
            '</div>' +
            '<div class="fin-orc-resumo-item">' +
                '<span class="fin-orc-resumo-label">Faturamento</span>' +
                '<span class="fin-orc-resumo-valor verde">R$ ' + (somaVendidos.toFixed(2).replace(".", ",")) + '</span>' +
            '</div>';
    }

    lista.forEach(function (o) {
        var statusLabel = o.status.charAt(0).toUpperCase() + o.status.slice(1);
        var itensHtml = o.itens.map(function (item) {
            return '<span>&bull; ' + esc(item.nome) + ' x' + item.quantidade + ' = R$ ' + ((item.subtotal || 0).toFixed(2).replace(".", ",")) + '</span>';
        }).join("");
        var obsHtml = o.observacoes ? '<div class="fin-orc-obs">Obs: ' + esc(o.observacoes) + '</div>' : "";

        container.innerHTML +=
            '<div class="fin-orc-item status-' + esc(o.status) + '">' +
                '<div class="fin-orc-top">' +
                    '<div>' +
                        '<div class="fin-orc-cliente">' + esc(o.cliente || "Sem nome") + '</div>' +
                        '<div class="fin-orc-data">' + formatarData(o.data) + '</div>' +
                    '</div>' +
                    '<span class="fin-orc-status status-' + esc(o.status) + '">' + statusLabel + '</span>' +
                    '<div class="fin-orc-total-valor">R$ ' + ((parseFloat(o.total) || 0).toFixed(2).replace(".", ",")) + '</div>' +
                    '<div class="fin-orc-actions">' +
                        '<button class="btn-pdf" onclick="gerarPDFOrcamento(\'' + o.id + '\')" title="Gerar PDF">PDF</button>' +
                        '<button class="btn-compartilhar" onclick="compartilharOrcamento(\'' + o.id + '\')" title="Compartilhar">Enviar</button>' +
                        '<button class="btn-editar" onclick="editarOrcamento(\'' + o.id + '\')">Editar</button>' +
                        (o.status !== "vendido" ? '<button class="btn-vendido" onclick="mudarStatusOrcamento(\'' + o.id + '\',\'vendido\')">Vendido</button>' : '') +
                        (o.status !== "cancelado" ? '<button class="btn-cancelar" onclick="mudarStatusOrcamento(\'' + o.id + '\',\'cancelado\')">Cancelar</button>' : '') +
                        '<button class="btn-excluir" onclick="deletarOrcamento(\'' + o.id + '\')">Excluir</button>' +
                    '</div>' +
                '</div>' +
                '<div class="fin-orc-itens">' + itensHtml + '</div>' +
                obsHtml +
            '</div>';
    });
}

function mudarStatusOrcamento(id, novoStatus) {
    if (!requireAdmin()) return;
    var lista = getOrcamentos();
    var o = lista.find(function (x) { return x.id === id; });
    if (!o) return;
    o.status = novoStatus;
    setData("financeiro_orcamentos", lista);
    renderOrcamentos();
    showToastSave("Orcamento marcado como \"" + novoStatus + "\"!");
}

async function deletarOrcamento(id) {
    if (!requireAdmin()) return;
    if (!await showConfirm("Excluir este orcamento?")) return;
    var lista = getOrcamentos().filter(function (o) { return o.id !== id; });
    setData("financeiro_orcamentos", lista);
    renderOrcamentos();
    showToastSave("Orcamento excluido.");
}

// ===== PDF ORCAMENTO =====
function gerarPDFOrcamento(id) {
    if (!requireAdmin()) return;
    var orcamentos = getOrcamentos();
    var orcamento = orcamentos.find(function (o) { return o.id === id; });
    if (!orcamento) return showToastAviso("Orcamento nao encontrado.");

    showLoading("Gerando PDF...");

    var itensHtml = orcamento.itens.map(function (item, idx) {
        var unit = "R$ " + ((item.valorUnitario || 0).toFixed(2).replace(".", ","));
        var sub = "R$ " + ((item.subtotal || 0).toFixed(2).replace(".", ","));
        return "<tr>" +
            '<td style="padding:8px 10px;border-bottom:1px solid #e2e8f0;text-align:center;font-size:12px;">' + (idx + 1) + "</td>" +
            '<td style="padding:8px 10px;border-bottom:1px solid #e2e8f0;font-size:12px;">' + esc(item.nome) + "</td>" +
            '<td style="padding:8px 10px;border-bottom:1px solid #e2e8f0;text-align:center;font-size:12px;">' + item.quantidade + "</td>" +
            '<td style="padding:8px 10px;border-bottom:1px solid #e2e8f0;text-align:right;font-size:12px;">' + unit + "</td>" +
            '<td style="padding:8px 10px;border-bottom:1px solid #e2e8f0;text-align:right;font-size:12px;font-weight:700;">' + sub + "</td>" +
            "</tr>";
    }).join("");

    var total = "R$ " + ((parseFloat(orcamento.total) || 0).toFixed(2).replace(".", ","));
    var data = orcamento.data || new Date().toISOString().split("T")[0];
    var dataFormatada = data.split("-").reverse().join("/");
    var cliente = orcamento.cliente || "Sem nome";
    var obs = orcamento.observacoes || "";
    var numOrcamento = "#" + orcamento.id.slice(-6).toUpperCase();

    var html = '<div id="pdf-orcamento" style="font-family:Arial,Helvetica,sans-serif;width:820px;padding:50px;background:#ffffff;color:#1e293b;box-sizing:border-box;">' +
        '<div style="display:flex;justify-content:space-between;align-items:flex-start;border-bottom:3px solid #d4a017;padding-bottom:16px;margin-bottom:20px;">' +
            '<div style="font-size:26px;font-weight:900;color:#0a1628;">ESPORTE <span style="color:#d4a017;">SAO PEDRO</span><div style="font-size:11px;color:#64748b;font-weight:400;margin-top:2px;">Portal Esportivo de Sao Pedro/SP</div></div>' +
            '<div style="text-align:right;">' +
                '<div style="font-size:26px;font-weight:800;color:#0a1628;letter-spacing:2px;">ORCAMENTO</div>' +
                '<div style="font-size:13px;color:#64748b;margin-top:2px;">' + numOrcamento + "</div>" +
            "</div>" +
        "</div>" +
        '<div style="display:flex;justify-content:space-between;margin-bottom:24px;padding:14px 20px;background:#f8fafc;">' +
            "<div>" +
                '<div style="font-size:10px;color:#94a3b8;text-transform:uppercase;letter-spacing:1px;">Cliente</div>' +
                '<div style="font-size:16px;font-weight:700;color:#0a1628;margin-top:4px;">' + esc(cliente) + "</div>" +
            "</div>" +
            '<div style="text-align:right;">' +
                '<div style="font-size:10px;color:#94a3b8;text-transform:uppercase;letter-spacing:1px;">Data</div>' +
                '<div style="font-size:16px;font-weight:600;color:#0a1628;margin-top:4px;">' + dataFormatada + "</div>" +
            "</div>" +
        "</div>" +
        '<table style="width:100%;border-collapse:collapse;margin-bottom:24px;">' +
            "<thead>" +
                '<tr style="background:#0a1628;color:#ffffff;">' +
                    '<th style="padding:10px 12px;text-align:center;font-size:11px;">#</th>' +
                    '<th style="padding:10px 12px;text-align:left;font-size:11px;">Item</th>' +
                    '<th style="padding:10px 12px;text-align:center;font-size:11px;">Qtd</th>' +
                    '<th style="padding:10px 12px;text-align:right;font-size:11px;">Valor Unit.</th>' +
                    '<th style="padding:10px 12px;text-align:right;font-size:11px;">Subtotal</th>' +
                "</tr>" +
            "</thead>" +
            "<tbody>" + itensHtml + "</tbody>" +
        "</table>" +
        '<div style="display:flex;justify-content:flex-end;margin-bottom:24px;">' +
            '<div style="background:#0a1628;color:#ffffff;padding:12px 36px;text-align:center;">' +
                '<div style="font-size:10px;text-transform:uppercase;letter-spacing:1px;opacity:0.7;">Total</div>' +
                '<div style="font-size:26px;font-weight:800;margin-top:2px;">' + total + "</div>" +
            "</div>" +
        "</div>" +
        (obs ? '<div style="padding:14px 20px;background:#fef9c3;margin-bottom:24px;border-left:4px solid #d4a017;">' +
            '<div style="font-size:10px;color:#854d0e;text-transform:uppercase;letter-spacing:1px;margin-bottom:4px;">Observacoes</div>' +
            '<div style="font-size:13px;color:#3b2f00;">' + esc(obs) + "</div>" +
        "</div>" : "") +
        '<div style="border-top:2px solid #e2e8f0;padding-top:16px;text-align:center;font-size:11px;color:#94a3b8;">' +
            '<div style="font-weight:600;color:#64748b;margin-bottom:2px;">Esporte Sao Pedro - Portal Esportivo</div>' +
            '<div style="margin-bottom:4px;">Sao Pedro/SP &bull; @esportesaopedro2026</div>' +
            '<div style="font-size:9px;">Documento gerado automaticamente. Valido por 30 dias.</div>' +
        "</div>" +
    "</div>";

    var div = document.createElement("div");
    div.innerHTML = html;
    div.style.position = "fixed";
    div.style.left = "0";
    div.style.top = "0";
    div.style.width = "820px";
    div.style.zIndex = "-9999";
    div.style.background = "#ffffff";
    document.body.appendChild(div);

    html2canvas(div, {
        scale: 2,
        useCORS: true,
        allowTaint: true,
        logging: false,
        backgroundColor: "#ffffff",
        width: 820,
        height: div.scrollHeight
    }).then(function (canvas) {
        var imgData = canvas.toDataURL("image/jpeg", 0.95);
        var { jsPDF } = window.jspdf;
        var pdf = new jsPDF({
            unit: "mm",
            format: "a4",
            orientation: "portrait"
        });
        var pageW = pdf.internal.pageSize.getWidth() - 10;
        var imgW = canvas.width;
        var imgH = canvas.height;
        var ratio = pageW / imgW;
        var finalH = imgH * ratio;
        var pageH = pdf.internal.pageSize.getHeight() - 10;
        if (finalH <= pageH) {
            pdf.addImage(imgData, "JPEG", 5, 5, pageW, finalH);
        } else {
            var y = 0;
            while (y < finalH) {
                if (y > 0) pdf.addPage();
                pdf.addImage(imgData, "JPEG", 5, 5 - y, pageW, finalH);
                y += pageH;
            }
        }
        pdf.save("orcamento-esporte-sao-pedro-" + orcamento.id.slice(-8) + ".pdf");
        if (div.parentNode) document.body.removeChild(div);
        hideLoading();
        showToastSave("PDF gerado com sucesso!");
    }).catch(function (err) {
        if (div.parentNode) document.body.removeChild(div);
        hideLoading();
        showToastErro("Erro ao gerar PDF: " + (err.message || "erro desconhecido"));
    });
}

function compartilharOrcamento(id) {
    if (!requireAdmin()) return;
    var orcamentos = getOrcamentos();
    var orcamento = orcamentos.find(function (o) { return o.id === id; });
    if (!orcamento) return showToastAviso("Orcamento nao encontrado.");

    var total = "R$ " + ((parseFloat(orcamento.total) || 0).toFixed(2).replace(".", ","));
    var cliente = orcamento.cliente || "Sem nome";
    var data = orcamento.data || "";
    var itensResumo = orcamento.itens.map(function (item) {
        return "- " + item.nome + " x" + item.quantidade + " = R$ " + ((item.subtotal || 0).toFixed(2).replace(".", ","));
    }).join("\n");

    var assunto = encodeURIComponent("Orcamento Esporte Sao Pedro - " + cliente);
    var corpo = encodeURIComponent(
        "Ola " + cliente + ",\n\n" +
        "Segue o orcamento do Esporte Sao Pedro:\n\n" +
        itensResumo + "\n\n" +
        "Total: " + total + "\n\n" +
        "Data: " + data + "\n\n" +
        "Atenciosamente,\nEquipe Esporte Sao Pedro\n" +
        "https://marquezbertin.github.io/esporte-sao-pedro/\n\n" +
        "---\nEste e um documento gerado automaticamente."
    );

    if (navigator.share) {
        navigator.share({
            title: "Orcamento - Esporte Sao Pedro",
            text: "Orcamento para " + cliente + " - Total: " + total,
            url: "https://marquezbertin.github.io/esporte-sao-pedro/"
        }).catch(function () {});
    } else {
        window.open("mailto:?subject=" + assunto + "&body=" + corpo, "_blank");
    }
}

function editarOrcamento(id) {
    if (!requireAdmin()) return;
    var orcamentos = getOrcamentos();
    var orcamento = orcamentos.find(function (o) { return o.id === id; });
    if (!orcamento) return showToastAviso("Orcamento nao encontrado.");

    _editandoOrcamentoId = id;
    document.getElementById("finCalcCliente").value = orcamento.cliente || "";
    document.getElementById("finCalcObs").value = orcamento.observacoes || "";
    document.getElementById("finCalcSalvarBtn").textContent = "Atualizar Orcamento";

    var cancelBtn = document.getElementById("finCalcCancelarEditBtn");
    if (cancelBtn) cancelBtn.style.display = "inline-block";

    // Selecionar e carregar itens
    orcamento.itens.forEach(function (item) {
        var cb = document.querySelector("#finCalcProdutos input[data-produto-id='" + item.produtoId + "']");
        if (cb) {
            cb.checked = true;
            var qtdInput = document.getElementById("finCalcQtd_" + item.produtoId);
            if (qtdInput) {
                qtdInput.value = item.quantidade;
                qtdInput.style.display = "inline-block";
            }
        }
    });

    recalcularOrcamento();
    window.scrollTo({ top: document.getElementById("finCalcProdutos").offsetTop - 100, behavior: "smooth" });
    showToastAviso("Editando orcamento. Ajuste os itens e clique em 'Atualizar Orcamento'.");
}

function cancelarEdicaoOrcamento() {
    _editandoOrcamentoId = null;
    document.getElementById("finCalcSalvarBtn").textContent = "Salvar Orcamento";
    var cancelBtn = document.getElementById("finCalcCancelarEditBtn");
    if (cancelBtn) cancelBtn.style.display = "none";
    limparCalculadora();
}

var RADIO_FONTES_PADRAO = [
    { nome: "Mixlr", url: "" },
    { nome: "Icecast", url: "" }
];

var RADIO_WIDGET_TOKEN_PADRAO = "fa2b8b5e-9518-4275-a141-2568ef9a6090";
var RADIO_WIDGET_SCRIPT_CARREGADO = false;

var _radioTentativa = 0;
var _radioListenerReady = false;

function radioValor(id) {
    var el = document.getElementById(id);
    return el ? el.value.trim() : "";
}

function getRadioConfig() {
    var cache = SupaDB.getCache()["radio_config"];
    var cfg = null;
    if (cache && typeof cache === "object" && !Array.isArray(cache)) cfg = cache;
    if (!cfg) {
        try { cfg = JSON.parse(localStorage.getItem("esp_radio_config") || "null"); } catch (e) {}
    }
    if (!cfg || typeof cfg !== "object" || Array.isArray(cfg)) cfg = {};
    var fontes = Array.isArray(cfg.fontes) ? cfg.fontes : RADIO_FONTES_PADRAO;
    return {
        titulo: cfg.titulo || "Rádio Esporte São Pedro",
        programa: cfg.programa || "",
        noAr: !!cfg.noAr,
        widgetToken: cfg.widgetToken === undefined ? RADIO_WIDGET_TOKEN_PADRAO : cfg.widgetToken,
        fontes: [0, 1].map(function (i) {
            var f = fontes[i] || {};
            return {
                nome: f.nome || RADIO_FONTES_PADRAO[i].nome,
                url: f.url || "",
                tipo: f.tipo || "auto"
            };
        })
    };
}

function getRadioList(chave) {
    var cache = SupaDB.getCache()[chave];
    if (Array.isArray(cache)) return cache;
    var local = null;
    try { local = JSON.parse(localStorage.getItem("esp_" + chave) || "null"); } catch (e) {}
    return Array.isArray(local) ? local : [];
}

function radioFontesAtivas() {
    return getRadioConfig().fontes.filter(function (f) { return !!f.url; });
}

function radioFonteAtual() {
    var fontes = radioFontesAtivas();
    if (!fontes.length) return null;
    return fontes[_radioTentativa % fontes.length];
}

function radioTipoFonte(fonte) {
    if (fonte.tipo && fonte.tipo !== "auto") return fonte.tipo;
    var url = String(fonte.url || "").toLowerCase();
    if (/\.(mp3|aac|m4a|ogg|opus)(\?|$)/.test(url) || /:\d{4,5}\//.test(url) || /\/stream|\/listen/.test(url)) return "audio";
    if (url.indexOf("/embed") !== -1) return "embed";
    return "link";
}

function radioMostrarTipo(tipo) {
    var audio = document.getElementById("radioAudio");
    var embed = document.getElementById("radioEmbed");
    var link = document.getElementById("radioLink");
    var widget = document.getElementById("radioWidget");
    if (audio) audio.style.display = tipo === "audio" ? "block" : "none";
    if (embed) embed.style.display = tipo === "embed" ? "block" : "none";
    if (link) link.style.display = tipo === "link" ? "inline-block" : "none";
    if (widget) widget.style.display = tipo === "widget" ? "block" : "none";
}

function renderRadioWidget(token) {
    var container = document.getElementById("radioWidget");
    if (!container) return;
    var chave = String(token || "").trim();
    if (!chave) {
        container.innerHTML = "";
        return;
    }
    if (container.getAttribute("data-token") === chave) return;
    container.setAttribute("data-token", chave);
    container.innerHTML = '<div class="cstrEmbed" data-type="newStreamPlayer" data-publicToken="' + esc(chave) + '" data-theme="light" data-color="DD2B58" data-channelId="" data-rendered="false">' +
        '<a href="https://www.caster.fm">Shoutcast Hosting</a>' +
        '<a href="https://www.caster.fm">Stream Hosting</a>' +
        '<a href="https://www.caster.fm">Radio Server Hosting</a>' +
        '</div>';
    if (!RADIO_WIDGET_SCRIPT_CARREGADO) {
        RADIO_WIDGET_SCRIPT_CARREGADO = true;
        var script = document.createElement("script");
        script.src = "https://cdn.cloud.caster.fm/widgets/embed.js";
        document.head.appendChild(script);
    } else if (typeof window.casterfmWidgetsRescan === "function") {
        window.casterfmWidgetsRescan();
    }
}

function aplicarRadioFonte(indice, darPlay) {
    var fontes = radioFontesAtivas();
    var audio = document.getElementById("radioAudio");
    var lbl = document.getElementById("radioFonte");
    var aviso = document.getElementById("radioAviso");
    if (!audio) return;
    if (!fontes.length) {
        audio.removeAttribute("src");
        radioMostrarTipo("nenhum");
        if (lbl) lbl.textContent = "";
        if (aviso) aviso.textContent = "Nenhuma fonte de transmissão configurada. Entre como Editor para cadastrar as URLs.";
        return;
    }
    _radioTentativa = ((indice % fontes.length) + fontes.length) % fontes.length;
    var fonte = fontes[_radioTentativa];
    var tipo = radioTipoFonte(fonte);
    radioMostrarTipo(tipo);
    if (tipo === "audio") {
        if (audio.getAttribute("src") !== fonte.url) {
            audio.src = fonte.url;
            audio.load();
        }
        if (darPlay) {
            var p = audio.play();
            if (p && typeof p.catch === "function") p.catch(function () {});
        }
    } else if (tipo === "embed") {
        var embed = document.getElementById("radioEmbed");
        if (embed && embed.getAttribute("data-src") !== fonte.url) {
            embed.innerHTML = '<iframe src="' + esc(fonte.url) + '" allow="autoplay" loading="lazy" title="Rádio Esporte São Pedro"></iframe>';
            embed.setAttribute("data-src", fonte.url);
        }
    } else {
        var link = document.getElementById("radioLink");
        if (link) {
            link.href = fonte.url;
            link.textContent = "Ouvir " + fonte.nome + " ↗";
        }
    }
    if (lbl) lbl.textContent = "Fonte: " + fonte.nome;
    if (aviso) aviso.textContent = "";
}

function setupRadioAudio() {
    var audio = document.getElementById("radioAudio");
    if (!audio || _radioListenerReady) return;
    _radioListenerReady = true;
    audio.addEventListener("playing", function () {
        var lbl = document.getElementById("radioFonte");
        var fonte = radioFonteAtual();
        if (lbl && fonte) lbl.textContent = "Fonte: " + fonte.nome;
        var aviso = document.getElementById("radioAviso");
        if (aviso) aviso.textContent = "";
    });
    audio.addEventListener("error", function () {
        var fontes = radioFontesAtivas();
        var aviso = document.getElementById("radioAviso");
        if (!fontes.length) return;
        if (_radioTentativa + 1 >= fontes.length) {
            if (aviso) aviso.textContent = "Não foi possível conectar às fontes configuradas. Verifique as URLs no painel admin.";
            return;
        }
        aplicarRadioFonte(_radioTentativa + 1, true);
    });
}

function renderRadioProgramacao() {
    var grid = document.getElementById("radioProgramacaoGrid");
    if (!grid) return;
    var itens = getRadioList("radio_programacao").slice().sort(function (a, b) {
        return String((a.data || "") + (a.hora || "")).localeCompare(String((b.data || "") + (b.hora || "")));
    });
    if (!itens.length) {
        grid.innerHTML = '<div class="empty-state"><div class="empty-state-icon">&#128197;</div><div class="empty-state-text">Nenhum programa agendado.</div></div>';
        return;
    }
    grid.innerHTML = itens.map(function (p) {
        return '<div class="radio-prog-card">' +
            '<span class="radio-prog-titulo">' + esc(p.titulo || "") + '</span>' +
            '<span class="radio-prog-meta">' + formatarData(p.data) + ' às ' + esc(p.hora || "") + '</span>' +
            (p.descricao ? '<p class="radio-prog-desc">' + esc(p.descricao) + '</p>' : '') +
            '</div>';
    }).join("");
}

function renderRadioArquivos() {
    var grid = document.getElementById("radioArquivosGrid");
    if (!grid) return;
    var itens = getRadioList("radio_arquivos").slice().sort(function (a, b) {
        return String(b.data || "").localeCompare(String(a.data || ""));
    });
    if (!itens.length) {
        grid.innerHTML = '<div class="empty-state"><div class="empty-state-icon">&#127897;</div><div class="empty-state-text">Nenhuma entrevista arquivada ainda.</div></div>';
        return;
    }
    grid.innerHTML = itens.map(function (a) {
        return '<div class="radio-arq-card">' +
            '<span class="radio-arq-titulo">' + esc(a.titulo || "") + '</span>' +
            '<span class="radio-arq-meta">' + formatarData(a.data) + '</span>' +
            (extrairSpotifyId(a.url || "") ? '<div class="episodio-card-embed"><iframe src="https://open.spotify.com/embed/episode/' + extrairSpotifyId(a.url) + '?theme=0" width="100%" height="232" frameborder="0" allowtransparency="true" allow="encrypted-media" loading="lazy"></iframe></div>' : '<audio controls preload="none" src="' + esc(a.url || "") + '"></audio>') +
            '</div>';
    }).join("");
}

function renderAdminRadioProgramacaoList() {
    var el = document.getElementById("adminRadioProgramacaoList");
    if (!el || !isAdmin()) return;
    var itens = getRadioList("radio_programacao");
    if (!itens.length) {
        el.innerHTML = '<p style="color:#94a3b8;font-size:0.85rem;">Nenhum programa agendado.</p>';
        return;
    }
    el.innerHTML = itens.map(function (p) {
        return '<div class="radio-admin-item">' +
            '<div class="radio-admin-item-info">' +
                '<span class="radio-admin-item-titulo">' + esc(p.titulo || "") + '</span>' +
                '<span class="radio-admin-item-meta">' + esc(p.data) + ' às ' + esc(p.hora || "") + '</span>' +
            '</div>' +
            '<button class="btn btn-danger btn-sm" onclick="removerRadioProgramacao(\'' + p.id + '\')">Remover</button>' +
        '</div>';
    }).join("");
}

function renderAdminRadioArquivosList() {
    var el = document.getElementById("adminRadioArquivosList");
    if (!el || !isAdmin()) return;
    var itens = getRadioList("radio_arquivos");
    if (!itens.length) {
        el.innerHTML = '<p style="color:#94a3b8;font-size:0.85rem;">Nenhum arquivo cadastrado.</p>';
        return;
    }
    el.innerHTML = itens.map(function (a) {
        return '<div class="radio-admin-item">' +
            '<div class="radio-admin-item-info">' +
                '<span class="radio-admin-item-titulo">' + esc(a.titulo || "") + '</span>' +
                '<span class="radio-admin-item-meta">' + formatarData(a.data) + '</span>' +
            '</div>' +
            '<button class="btn btn-danger btn-sm" onclick="removerRadioArquivo(\'' + a.id + '\')">Remover</button>' +
        '</div>';
    }).join("");
}

function carregarRadioAdminForm() {
    var cfg = getRadioConfig();
    var campos = {
        radioCfgTitulo: cfg.titulo,
        radioCfgNome1: cfg.fontes[0].nome,
        radioCfgFonte1: cfg.fontes[0].url,
        radioCfgTipo1: cfg.fontes[0].tipo,
        radioCfgNome2: cfg.fontes[1].nome,
        radioCfgFonte2: cfg.fontes[1].url,
        radioCfgTipo2: cfg.fontes[1].tipo,
        radioCfgWidgetToken: cfg.widgetToken,
        radioCfgPrograma: cfg.programa
    };
    Object.keys(campos).forEach(function (id) {
        var el = document.getElementById(id);
        if (el) el.value = campos[id];
    });
    var noAr = document.getElementById("radioCfgNoAr");
    if (noAr) noAr.checked = cfg.noAr;
}

function renderRadio() {
    var titulo = document.getElementById("radioTitulo");
    if (!titulo) return;
    var cfg = getRadioConfig();
    titulo.textContent = cfg.titulo;

    var badge = document.getElementById("radioLiveBadge");
    if (badge) badge.style.display = cfg.noAr ? "inline-flex" : "none";

    var prog = document.getElementById("radioProgramaAtual");
    if (prog) prog.textContent = cfg.programa ? "No ar agora: " + cfg.programa : "Entrevistas e transmissões ao vivo";

    var aviso = document.getElementById("radioAviso");

    if (cfg.widgetToken) {
        radioMostrarTipo("widget");
        renderRadioWidget(cfg.widgetToken);
        if (aviso) aviso.textContent = cfg.noAr ? "Transmissão ao vivo." : "Fora do ar no momento. Confira a programação abaixo.";
    } else {
        setupRadioAudio();
        var fontes = radioFontesAtivas();
        if (!fontes.length) {
            aplicarRadioFonte(0, false);
        } else {
            aplicarRadioFonte(_radioTentativa, false);
            if (aviso && !cfg.noAr) aviso.textContent = "Fora do ar no momento. Confira a programação abaixo.";
        }
    }

    renderRadioProgramacao();
    renderRadioArquivos();

    if (isAdmin()) {
        carregarRadioAdminForm();
        renderAdminRadioProgramacaoList();
        renderAdminRadioArquivosList();
    }
}

function salvarRadioConfig() {
    if (!requireAdmin()) return;
    var cfg = {
        titulo: radioValor("radioCfgTitulo") || "Rádio Esporte São Pedro",
        fontes: [
            { nome: radioValor("radioCfgNome1") || "Mixlr", url: radioValor("radioCfgFonte1"), tipo: radioValor("radioCfgTipo1") || "auto" },
            { nome: radioValor("radioCfgNome2") || "Icecast", url: radioValor("radioCfgFonte2"), tipo: radioValor("radioCfgTipo2") || "auto" }
        ],
        widgetToken: radioValor("radioCfgWidgetToken") || RADIO_WIDGET_TOKEN_PADRAO,
        programa: radioValor("radioCfgPrograma"),
        noAr: !!(document.getElementById("radioCfgNoAr") && document.getElementById("radioCfgNoAr").checked)
    };
    return saveData("radio_config", cfg).then(function () {
        renderRadio();
        showToastSave("Configuração da rádio salva!");
    });
}

function salvarRadioProgramacao() {
    if (!requireAdmin()) return;
    var titulo = radioValor("radioProgTitulo");
    var data = radioValor("radioProgData");
    var hora = radioValor("radioProgHora");
    if (!titulo || !data || !hora) return showToastAviso("Preencha título, data e horário.");
    var itens = getRadioList("radio_programacao");
    itens.push({ id: gerarId(), titulo: titulo, data: data, hora: hora, descricao: radioValor("radioProgDesc") });
    setData("radio_programacao", itens);
    ["radioProgTitulo", "radioProgData", "radioProgHora", "radioProgDesc"].forEach(function (id) {
        var el = document.getElementById(id);
        if (el) el.value = "";
    });
    renderRadioProgramacao();
    renderAdminRadioProgramacaoList();
    showToastSave("Programa agendado!");
}

function removerRadioProgramacao(id) {
    if (!requireAdmin()) return;
    if (!confirm("Excluir este programa?")) return;
    var itens = getRadioList("radio_programacao").filter(function (p) { return p.id !== id; });
    setData("radio_programacao", itens);
    renderRadioProgramacao();
    renderAdminRadioProgramacaoList();
    showToastSave("Programa removido!");
}

function salvarRadioArquivo() {
    if (!requireAdmin()) return;
    var titulo = radioValor("radioArqTitulo");
    var url = radioValor("radioArqUrl");
    var data = radioValor("radioArqData");
    if (!titulo || !url) return showToastAviso("Preencha título e URL do áudio.");
    if (!/^https?:\/\//i.test(url)) return showToastAviso("Use uma URL completa, começando com http:// ou https://.");
    var itens = getRadioList("radio_arquivos");
    itens.push({ id: gerarId(), titulo: titulo, url: url, data: data || tvHojeLocal() });
    setData("radio_arquivos", itens);
    ["radioArqTitulo", "radioArqUrl", "radioArqData"].forEach(function (fieldId) {
        var el = document.getElementById(fieldId);
        if (el) el.value = "";
    });
    renderRadioArquivos();
    renderAdminRadioArquivosList();
    showToastSave("Arquivo adicionado!");
}

function removerRadioArquivo(id) {
    if (!requireAdmin()) return;
    if (!confirm("Excluir este arquivo?")) return;
    var itens = getRadioList("radio_arquivos").filter(function (a) { return a.id !== id; });
    setData("radio_arquivos", itens);
    renderRadioArquivos();
    renderAdminRadioArquivosList();
    showToastSave("Arquivo removido!");
}

function renderMidias() {
    var live = document.getElementById("midiasLive");
    var programacao = document.getElementById("midiasProgramacao");
    var arquivos = document.getElementById("midiasArquivos");
    if (live) live.innerHTML = "";
    if (programacao) programacao.innerHTML = "";
    if (arquivos) arquivos.innerHTML = "";

    var tvProgramacao = getTvProgramacao();
    var tvArquivos = getTvEpisodios();
    var radioProgramacao = getRadioList("radio_programacao");
    var radioArquivos = getRadioList("radio_arquivos");

    if (live) {
        live.innerHTML = '<div class="card-panel-header"><h3>Transmissoes</h3></div>';
    }
    if (programacao) {
        programacao.innerHTML = '<div class="card-panel-header"><h3>Programacao</h3></div>' +
            '<div id="midiasProgramacaoGrid" class="programacao-grid"></div>';
        var grid = document.getElementById("midiasProgramacaoGrid");
        if (grid) {
            grid.innerHTML = tvProgramacao.concat(radioProgramacao).map(function (p) {
                return '<div class="programacao-card"><div class="programacao-info"><h4>' + esc(p.titulo || "") + '</h4><p>' + esc(p.data || "") + ' as ' + esc(p.hora || "") + '</p></div></div>';
            }).join("");
        }
    }
    if (arquivos) {
        arquivos.innerHTML = '<div class="card-panel-header"><h3>Arquivos / Podcasts</h3></div>' +
            '<div id="midiasArquivosGrid" class="radio-arquivos-grid"></div>';
        var grid = document.getElementById("midiasArquivosGrid");
        if (grid) {
            grid.innerHTML = tvArquivos.concat(radioArquivos).map(function (a) {
                var spotifyId = extrairSpotifyId(a.url || "");
                var html = spotifyId
                    ? '<div class="episodio-card-embed"><iframe src="https://open.spotify.com/embed/episode/' + spotifyId + '?theme=0" width="100%" height="232" frameborder="0" allowtransparency="true" allow="encrypted-media" loading="lazy"></iframe></div>'
                    : '<audio controls preload="none" src="' + esc(a.url || "") + '"></audio>';
                return '<div class="radio-arq-card">' + html + '</div>';
            }).join("");
        }
    }
}
