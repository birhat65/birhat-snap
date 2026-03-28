const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const app = express();
const PORT = Number(process.env.PORT || 3000);
const HOST = '0.0.0.0';
const MOCK_MODE = String(process.env.MOCK_MODE || 'true').toLowerCase() === 'true';
const SNAP_ACCESS_TOKEN = process.env.SNAP_ACCESS_TOKEN || '';
const DISCORD_INVITE_URL = process.env.DISCORD_INVITE_URL || 'https://discord.gg/v24yxhDADK';
const SITE_NAME = process.env.SITE_NAME || 'Birhat Snapchat Viewer';
const SITE_URL = process.env.SITE_URL || `http://localhost:${PORT}`;
const SNAP_API_BASE = 'https://businessapi.snapchat.com/public/v1';

let visitorCount = 0;
const seenVisitors = new Set();

app.use(cors());
app.use(express.json());
app.use((req, res, next) => {
  if (req.method === 'GET' && (req.path === '/' || req.path === '/index.html')) {
    const ip = req.headers['x-forwarded-for']?.split(',')[0]?.trim() || req.socket.remoteAddress || 'unknown';
    if (!seenVisitors.has(ip)) {
      seenVisitors.add(ip);
      visitorCount += 1;
    }
  }
  next();
});
app.use(express.static(path.join(__dirname, '..', 'public')));

function ensureTokenIfNeeded() {
  if (!MOCK_MODE && !SNAP_ACCESS_TOKEN) {
    const error = new Error('SNAP_ACCESS_TOKEN eksik. Canlı mod için token ekleyin veya MOCK_MODE=true kullanın.');
    error.status = 400;
    throw error;
  }
}

async function snapFetch(endpoint, params = {}) {
  ensureTokenIfNeeded();
  if (MOCK_MODE) return null;

  const url = new URL(`${SNAP_API_BASE}${endpoint}`);
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      url.searchParams.append(key, String(value));
    }
  });

  const response = await fetch(url, {
    headers: {
      Authorization: `Bearer ${SNAP_ACCESS_TOKEN}`,
      'Content-Type': 'application/json'
    }
  });

  const text = await response.text();
  let data = {};
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = { raw: text };
  }

  if (!response.ok) {
    const error = new Error(data.display_message || data.debug_message || `Snap API hatası: ${response.status}`);
    error.status = response.status;
    error.details = data;
    throw error;
  }

  return data;
}

function seed(query) {
  const clean = (query || 'creator').trim() || 'creator';
  const username = clean.toLowerCase().replace(/\s+/g, '_');
  return {
    id: `mock-${username}`,
    display_name: clean,
    description: `${clean} için örnek public Snapchat profili. Gerçek sonuçlar için resmi erişim gerekir.`,
    category: 'CREATOR',
    subcategory: 'ENTERTAINMENT',
    website: 'https://www.snapchat.com',
    snap_user_name: username,
    profile_tier: 'PUBLIC PROFILE',
    subscriber_count: 18420,
    logo_urls: {
      original_logo_url: '/hero-bg.png'
    }
  };
}

function buildMockSearch(query) {
  const profile = seed(query);
  return {
    request_status: 'SUCCESS',
    public_profiles: [
      { sub_request_status: 'SUCCESS', public_profile: profile }
    ]
  };
}

function buildMockAssets(profileId, query) {
  const baseTitle = query || 'Creator';
  const thumb = '/hero-bg.png';
  return {
    profileId,
    saved_stories: [
      { id: `${profileId}-story-1`, title: `${baseTitle} story 1`, thumbnail_url: thumb, created_at: '2026-03-28T14:00:00Z', kind: 'Story', media_url: thumb },
      { id: `${profileId}-story-2`, title: `${baseTitle} story 2`, thumbnail_url: thumb, created_at: '2026-03-27T09:30:00Z', kind: 'Story', media_url: thumb },
      { id: `${profileId}-story-3`, title: `${baseTitle} story 3`, thumbnail_url: thumb, created_at: '2026-03-26T19:00:00Z', kind: 'Story', media_url: thumb }
    ],
    spotlights: [
      { id: `${profileId}-spotlight-1`, title: `${baseTitle} spotlight 1`, thumbnail_url: thumb, created_at: '2026-03-25T18:10:00Z', kind: 'Video', media_url: thumb },
      { id: `${profileId}-spotlight-2`, title: `${baseTitle} spotlight 2`, thumbnail_url: thumb, created_at: '2026-03-23T16:20:00Z', kind: 'Video', media_url: thumb }
    ],
    media: [
      { id: `${profileId}-media-1`, title: `${baseTitle} public media`, thumbnail_url: thumb, created_at: '2026-03-22T10:00:00Z', kind: 'Photo', media_url: thumb },
      { id: `${profileId}-media-2`, title: `${baseTitle} featured clip`, thumbnail_url: thumb, created_at: '2026-03-20T11:40:00Z', kind: 'Video', media_url: thumb }
    ]
  };
}

function normalizeMediaItem(item, fallbackKind = 'Public') {
  return {
    id: item.id || item.story_id || item.spotlight_id || item.media_id || `item-${Math.random().toString(36).slice(2, 8)}`,
    title: item.title || item.name || item.caption || item.snap_user_name || 'Public içerik',
    thumbnail_url: item.thumbnail_url || item.thumbnailUrl || item.cover_media_url || item.media_url || '/hero-bg.png',
    created_at: item.created_at || item.creation_time || item.last_updated_at || null,
    kind: item.kind || item.media_type || fallbackKind,
    media_url: item.media_url || item.video_url || item.story_url || item.url || item.thumbnail_url || '/hero-bg.png'
  };
}

app.get('/api/health', (req, res) => {
  res.json({ ok: true, mockMode: MOCK_MODE, siteName: SITE_NAME, siteUrl: SITE_URL, discordInviteUrl: DISCORD_INVITE_URL });
});

app.get('/api/config', (req, res) => {
  res.json({ siteName: SITE_NAME, siteUrl: SITE_URL, discordInviteUrl: DISCORD_INVITE_URL, mockMode: MOCK_MODE, visitorCount });
});

app.get('/api/profile/search', async (req, res) => {
  try {
    const query = String(req.query.query || '').trim();
    if (!query) {
      return res.status(400).json({ message: 'Lütfen Snapchat kullanıcı adı veya profil adı gir.' });
    }

    if (MOCK_MODE) {
      return res.json(buildMockSearch(query));
    }

    const data = await snapFetch('/public_profiles/search', {
      query,
      includeStandard: 'true',
      limit: 12
    });

    res.json(data);
  } catch (error) {
    res.status(error.status || 500).json({
      message: error.message || 'Arama yapılamadı.',
      details: error.details || null
    });
  }
});

app.get('/api/profile/:profileId/assets', async (req, res) => {
  try {
    const { profileId } = req.params;
    const query = String(req.query.query || '').trim();

    if (MOCK_MODE) {
      return res.json(buildMockAssets(profileId, query));
    }

    const [savedStories, spotlights] = await Promise.all([
      snapFetch(`/public_profiles/${profileId}/saved_stories`, { limit: 12 }),
      snapFetch(`/public_profiles/${profileId}/spotlights`, { limit: 12 })
    ]);

    const stories = (savedStories.saved_stories || savedStories.stories || []).map((item) => normalizeMediaItem(item, 'Story'));
    const spotlightItems = (spotlights.spotlights || []).map((item) => normalizeMediaItem(item, 'Video'));

    res.json({
      profileId,
      saved_stories: stories,
      spotlights: spotlightItems,
      media: []
    });
  } catch (error) {
    res.status(error.status || 500).json({
      message: error.message || 'İçerikler alınamadı.',
      details: error.details || null
    });
  }
});

app.get('/api/stats', (req, res) => {
  res.json({ visitorCount });
});

app.get('/sitemap.xml', (req, res) => {
  res.type('application/xml');
  res.send(`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${SITE_URL}</loc>
    <changefreq>weekly</changefreq>
    <priority>0.9</priority>
  </url>
</urlset>`);
});

app.get('/robots.txt', (req, res) => {
  res.type('text/plain');
  res.send(`User-agent: *\nAllow: /\nSitemap: ${SITE_URL}/sitemap.xml\n`);
});

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'public', 'index.html'));
});

app.listen(PORT, HOST, () => {
  console.log(`${SITE_NAME} çalışıyor: ${SITE_URL}`);
  console.log(`MOCK_MODE=${MOCK_MODE}`);
});
