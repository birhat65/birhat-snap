const form = document.getElementById('searchForm');
const queryInput = document.getElementById('query');
const statusBox = document.getElementById('status');
const resultsBox = document.getElementById('results');
const contentArea = document.getElementById('contentArea');
const shareSiteBtn = document.getElementById('shareSiteBtn');
const discordInviteBtn = document.getElementById('discordInviteBtn');
const visitorCountEl = document.getElementById('visitorCount');
const modeBadge = document.getElementById('modeBadge');
const modeText = document.getElementById('modeText');
const mediaModal = document.getElementById('mediaModal');
const modalBody = document.getElementById('modalBody');
const closeModalBtn = document.getElementById('closeModalBtn');

let appConfig = {
  siteName: 'Birhat Snapchat Viewer',
  siteUrl: window.location.origin,
  discordInviteUrl: 'https://discord.gg/v24yxhDADK',
  mockMode: true,
  visitorCount: 0
};


function isSnapUrl(value = '') {
  return /^https?:\/\/(www\.)?snapchat\.com\//i.test(String(value).trim());
}

function buildAvatarDataUri(name = '') {
  const clean = String(name || '?').trim();
  const initial = clean.charAt(0).toUpperCase() || '?';
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="320" height="320" viewBox="0 0 320 320">
      <defs>
        <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#fffc00"/>
          <stop offset="100%" stop-color="#f5a524"/>
        </linearGradient>
      </defs>
      <rect width="320" height="320" rx="160" fill="url(#g)"/>
      <text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle" font-family="Inter, Arial, sans-serif" font-size="148" font-weight="800" fill="#0b1020">${initial}</text>
    </svg>`;
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

function normalizeUsername(value = '') {
  return String(value).trim().replace(/^@/, '').replace(/^https?:\/\/(www\.)?snapchat\.com\/add\//i, '').replace(/\/$/, '');
}

function createLocalProfile(query) {
  const username = normalizeUsername(query);
  return {
    id: `local-${username || 'unknown'}`,
    display_name: username || query,
    description: 'Bu görünüm kullanıcı adıyla hızlı profil açma için hazırlandı. Canlı public sonuçlar varsa Snapchat veya resmi erişimle açılır.',
    snap_user_name: username,
    subscriber_count: null,
    profile_tier: 'USERNAME VIEW',
    website: `https://www.snapchat.com/add/${encodeURIComponent(username)}`,
    logo_urls: {
      original_logo_url: buildAvatarDataUri(username)
    }
  };
}

function createUrlProfile(url) {
  return {
    id: `url-${Date.now()}`,
    display_name: 'Public Snapchat içerik bağlantısı',
    description: 'Bağlantı girildi. İçerik aşağıda canlı bağlantı olarak açılmaya hazır.',
    snap_user_name: '',
    subscriber_count: null,
    profile_tier: 'PUBLIC URL',
    website: url,
    logo_urls: {
      original_logo_url: '/hero-bg.png'
    }
  };
}

function renderEmbeddedUrl(url) {
  contentArea.innerHTML = `
    <section class="content-grid single-column">
      <div class="content-block card embed-block">
        <div class="block-head">
          <h3>Public Snapchat içeriği</h3>
          <span>Canlı bağlantı</span>
        </div>
        <div class="embed-wrap">
          <iframe class="snap-embed-frame" src="${escapeHtml(url)}" loading="lazy" referrerpolicy="no-referrer"></iframe>
        </div>
        <div class="embed-actions">
          <a class="btn btn-primary btn-small" href="${escapeHtml(url)}" target="_blank" rel="noreferrer">Snapchat içeriğini aç</a>
        </div>
      </div>
    </section>
  `;
}

function renderUsernameActions(profile) {
  const username = profile.snap_user_name || '';
  contentArea.innerHTML = `
    <section class="content-grid single-column">
      <div class="content-block card embed-block">
        <div class="block-head">
          <h3>@${escapeHtml(username)}</h3>
          <span>Hızlı aç</span>
        </div>
        <div class="username-actions-grid">
          <a class="quick-card" href="https://www.snapchat.com/add/${encodeURIComponent(username)}" target="_blank" rel="noreferrer">
            <strong>Profili Snapchat'ta aç</strong>
            <span>Gerçek public profil sayfasına git</span>
          </a>
          <button class="quick-card quick-card-button" type="button" id="copySnapLinkBtn">
            <strong>Profil linkini kopyala</strong>
            <span>Arkadaşına kolayca paylaş</span>
          </button>
        </div>
        <p class="helper mt-12">Public story veya spotlight bağlantın varsa aynı kutuya yapıştır. O zaman içerik alanında doğrudan bağlantı görünümü açılır.</p>
      </div>
    </section>
  `;
  document.getElementById('copySnapLinkBtn')?.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(`https://www.snapchat.com/add/${username}`);
      setStatus('Snapchat profil linki kopyalandı.', 'success');
    } catch {
      setStatus('Link kopyalanamadı.', 'error');
    }
  });
}

function escapeHtml(value = '') {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

function formatNumber(value) {
  const number = Number(value);
  if (Number.isNaN(number)) return value || '—';
  return new Intl.NumberFormat('tr-TR').format(number);
}

function formatDate(value) {
  if (!value) return 'Tarih yok';
  return new Intl.DateTimeFormat('tr-TR', {
    dateStyle: 'medium',
    timeStyle: 'short'
  }).format(new Date(value));
}

function setStatus(message, type = 'info') {
  if (!message) {
    statusBox.innerHTML = '';
    return;
  }

  statusBox.innerHTML = `
    <div class="shell">
      <div class="status-card ${type}">${message}</div>
    </div>
  `;
}

function updateTopStats() {
  visitorCountEl.textContent = formatNumber(appConfig.visitorCount || 0);
  modeBadge.textContent = appConfig.mockMode ? 'Demo mod' : 'Canlı mod';
  modeText.textContent = appConfig.mockMode
    ? 'Gerçek public sonuçlar için resmi Snap erişimi gerekir.'
    : 'Site resmi erişimle public sonuç göstermeye hazır.';
}

function updateDiscordLinks() {
  discordInviteBtn.href = appConfig.discordInviteUrl;
}

function openModal(item) {
  const mediaSrc = item.media_url || item.thumbnail_url || '/hero-bg.png';
  const isVideo = String(item.kind || '').toLowerCase().includes('video');

  modalBody.innerHTML = `
    <div class="modal-media-wrap">
      ${isVideo ? `<video class="modal-media" controls playsinline src="${mediaSrc}" poster="${item.thumbnail_url || '/hero-bg.png'}"></video>` : `<img class="modal-media" src="${mediaSrc}" alt="${escapeHtml(item.title || 'İçerik')}" />`}
    </div>
    <div class="modal-meta">
      <span class="pill soft">${escapeHtml(item.kind || 'Public')}</span>
      <h3>${escapeHtml(item.title || 'İçerik')}</h3>
      <p>${escapeHtml(formatDate(item.created_at))}</p>
    </div>
  `;

  mediaModal.classList.remove('hidden');
  mediaModal.setAttribute('aria-hidden', 'false');
  document.body.classList.add('modal-open');
}

function closeModal() {
  mediaModal.classList.add('hidden');
  mediaModal.setAttribute('aria-hidden', 'true');
  modalBody.innerHTML = '';
  document.body.classList.remove('modal-open');
}

function mediaCard(item) {
  return `
    <article class="media-card" data-item='${JSON.stringify(item).replaceAll("'", '&#39;')}'>
      <button type="button" class="media-open-btn">
        <div class="thumb-wrap">
          <img src="${item.thumbnail_url || '/hero-bg.png'}" alt="${escapeHtml(item.title || 'İçerik')}" />
          <span class="thumb-badge">${escapeHtml(item.kind || 'Public')}</span>
          <span class="play-badge">Aç</span>
        </div>
        <div class="media-body">
          <h4>${escapeHtml(item.title || 'İçerik')}</h4>
          <p>${escapeHtml(formatDate(item.created_at))}</p>
        </div>
      </button>
    </article>
  `;
}

function sectionBlock(title, items, emptyText) {
  return `
    <div class="content-block card">
      <div class="block-head">
        <h3>${title}</h3>
        <span>${items.length}</span>
      </div>
      <div class="media-grid">${items.length ? items.map(mediaCard).join('') : `<div class="empty">${emptyText}</div>`}</div>
    </div>
  `;
}

function attachMediaEvents() {
  document.querySelectorAll('.media-open-btn').forEach((button) => {
    button.addEventListener('click', () => {
      const article = button.closest('.media-card');
      const raw = article?.dataset.item || '{}';
      const normalized = JSON.parse(raw.replaceAll('&#39;', "'"));
      openModal(normalized);
    });
  });
}

function renderContentSections(data) {
  const stories = data.saved_stories || [];
  const spotlights = data.spotlights || [];
  const media = data.media || [];

  contentArea.innerHTML = `
    <section class="content-grid">
      ${sectionBlock('Stories', stories, 'Public story bulunamadı.')}
      ${sectionBlock('Videolar / Spotlight', spotlights, 'Public video bulunamadı.')}
      ${sectionBlock('Fotoğraflar / Medya', media, 'Ek public medya bulunamadı.')}
    </section>
  `;

  attachMediaEvents();
}

function renderProfile(profile, query) {
  const image = profile.logo_urls?.original_logo_url || '/hero-bg.png';
  resultsBox.innerHTML = `
    <div class="shell">
      <article class="profile card">
        <div class="profile-left">
          <a class="profile-image-link" href="${profile.website || (profile.snap_user_name ? `https://www.snapchat.com/add/${profile.snap_user_name}` : '#')}" target="_blank" rel="noreferrer"><img class="profile-image" src="${image}" alt="${escapeHtml(profile.display_name || 'Profil')}" /></a>
          <div class="profile-copy">
            <span class="pill soft">${escapeHtml(profile.profile_tier || 'PUBLIC PROFILE')}</span>
            <h2>${escapeHtml(profile.display_name || 'İsimsiz profil')}</h2>
            <p class="muted">@${escapeHtml(profile.snap_user_name || 'unknown')}</p>
            <p class="bio">${escapeHtml(profile.description || 'Açıklama yok.')}</p>
          </div>
        </div>

        <div class="profile-right">
          <div class="metric">
            <strong>${profile.subscriber_count != null ? formatNumber(profile.subscriber_count) : '—'}</strong>
            <span>${profile.subscriber_count != null ? 'Takipçi / abone' : 'Canlı takipçi verisi yok'}</span>
          </div>
          <div class="profile-links">
            ${profile.website ? `<a class="btn btn-secondary btn-small" href="${profile.website}" target="_blank" rel="noreferrer">Website</a>` : ''}
            ${profile.snap_user_name ? `<a class="btn btn-primary btn-small" href="https://www.snapchat.com/add/${profile.snap_user_name}" target="_blank" rel="noreferrer">Snapchat profilini aç</a>` : ''}
            <button type="button" id="shareProfileBtn" class="btn btn-secondary btn-small">Arkadaşına paylaş</button>
            <button type="button" id="loadContentBtn" class="btn btn-primary btn-small">Story ve videoları göster</button>
          </div>
        </div>
      </article>
    </div>
  `;

  document.getElementById('shareProfileBtn')?.addEventListener('click', async () => {
    const shareText = `${profile.display_name || query} profilini Birhat Snapchat Viewer üzerinde gördüm.`;
    const shareUrl = `${appConfig.siteUrl}/?q=${encodeURIComponent(query)}`;

    if (navigator.share) {
      try {
        await navigator.share({ title: appConfig.siteName, text: shareText, url: shareUrl });
        setStatus('Profil paylaşma penceresi açıldı.', 'success');
      } catch {
        setStatus('Paylaşım iptal edildi.', 'info');
      }
      return;
    }

    try {
      await navigator.clipboard.writeText(shareUrl);
      setStatus('Profil linki panoya kopyalandı.', 'success');
    } catch {
      setStatus('Paylaşım linki kopyalanamadı.', 'error');
    }
  });

  document.getElementById('loadContentBtn')?.addEventListener('click', () => {
    if (profile.id?.startsWith('local-')) {
      renderUsernameActions(profile);
      setStatus('Kullanıcı adı için hızlı açma görünümü hazırlandı.', 'success');
      contentArea.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    if (profile.id?.startsWith('url-') && profile.website) {
      renderEmbeddedUrl(profile.website);
      setStatus('Public Snapchat bağlantısı yüklendi.', 'success');
      contentArea.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    loadAssets(profile.id, query);
  });
}

async function loadAssets(profileId, query) {
  setStatus('Public story ve videolar getiriliyor...', 'info');
  contentArea.innerHTML = '';

  try {
    const response = await fetch(`/api/profile/${encodeURIComponent(profileId)}/assets?query=${encodeURIComponent(query)}`);
    const data = await response.json();

    if (!response.ok) throw new Error(data.message || 'İçerikler alınamadı.');

    renderContentSections(data);
    setStatus('Public içerikler yüklendi.', 'success');
    contentArea.scrollIntoView({ behavior: 'smooth', block: 'start' });
  } catch (error) {
    setStatus(error.message, 'error');
  }
}

async function loadConfig() {
  try {
    const response = await fetch('/api/config');
    const data = await response.json();
    appConfig = { ...appConfig, ...data };
  } catch {
    // fallback
  }

  document.title = appConfig.siteName;
  updateDiscordLinks();
  updateTopStats();
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  const query = queryInput.value.trim();
  if (!query) return;

  setStatus('Profil aranıyor...', 'info');
  resultsBox.innerHTML = '';
  contentArea.innerHTML = '';

  try {
    if (isSnapUrl(query)) {
      const profile = createUrlProfile(query);
      renderProfile(profile, query);
      renderEmbeddedUrl(query);
      setStatus('Public Snapchat bağlantısı hazırlandı.', 'success');
      resultsBox.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }

    if (appConfig.mockMode) {
      const profile = createLocalProfile(query);
      renderProfile(profile, query);
      renderUsernameActions(profile);
      setStatus('Kullanıcı adı görünümü hazırlandı. Canlı sonuçlar için token eklersen gerçek public veri kullanılır.', 'success');
      resultsBox.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }

    const response = await fetch(`/api/profile/search?query=${encodeURIComponent(query)}`);
    const data = await response.json();

    if (!response.ok) throw new Error(data.message || 'Arama yapılamadı.');

    const profile = data.public_profiles?.[0]?.public_profile;
    if (!profile) {
      setStatus('Sonuç bulunamadı. Farklı bir isim dene.', 'error');
      return;
    }

    renderProfile(profile, query);
    setStatus('Profil bulundu.', 'success');
    resultsBox.scrollIntoView({ behavior: 'smooth', block: 'start' });
  } catch (error) {
    setStatus(error.message, 'error');
  }
});

shareSiteBtn.addEventListener('click', async () => {
  if (navigator.share) {
    try {
      await navigator.share({
        title: appConfig.siteName,
        text: 'Birhat Snapchat Viewer sitesine bak.',
        url: appConfig.siteUrl
      });
      setStatus('Site paylaşım penceresi açıldı.', 'success');
    } catch {
      setStatus('Paylaşım iptal edildi.', 'info');
    }
    return;
  }

  try {
    await navigator.clipboard.writeText(appConfig.siteUrl);
    setStatus('Site linki panoya kopyalandı.', 'success');
  } catch {
    setStatus('Site linki kopyalanamadı.', 'error');
  }
});

closeModalBtn.addEventListener('click', closeModal);
mediaModal.addEventListener('click', (event) => {
  if (event.target.dataset.close === 'true') closeModal();
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && !mediaModal.classList.contains('hidden')) closeModal();
});

function applyQueryFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const q = params.get('q');
  if (q) {
    queryInput.value = q;
    form.requestSubmit();
  }
}

loadConfig().then(applyQueryFromUrl);
