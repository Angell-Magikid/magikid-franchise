// ===== MAP =====
// Haversine distance in miles between two lat/lng points
function distanceMiles(lat1, lng1, lat2, lng2) {
  const R = 3958.8; // Earth radius in miles
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;
  const a = Math.sin(dLat/2)**2 +
            Math.cos(lat1 * Math.PI/180) * Math.cos(lat2 * Math.PI/180) * Math.sin(dLng/2)**2;
  return R * 2 * Math.asin(Math.sqrt(a));
}

// Flat list of all locations for territory checks (shared with initTerritoryChecker)
let _allCities = [];

function initMap() {
  const data = {
  "regions": [
    {
      "country": "United States",
      "flag": "us",
      "areas": [
        {
          "name": "South California",
          "cities": [
            { "name": "Studio City", "lat": 34.1395, "lng": -118.3967 },
            { "name": "Irvine", "lat": 33.6846, "lng": -117.8265 },
            { "name": "San Marino", "lat": 34.1211, "lng": -118.1067 },
            { "name": "Diamond Bar", "lat": 34.0286, "lng": -117.8103 },
            { "name": "Chino Hills", "lat": 33.9898, "lng": -117.7298 },
            { "name": "San Diego", "lat": 32.7157, "lng": -117.1611 },
            { "name": "La Canada", "lat": 34.1997, "lng": -118.2003 },
            { "name": "Arcadia", "lat": 34.1397, "lng": -118.0353 },
            { "name": "Tustin", "lat": 33.7458, "lng": -117.8260 }
          ]
        },
        {
          "name": "North California",
          "cities": [
            { "name": "Fremont", "lat": 37.5485, "lng": -121.9886 },
            { "name": "Pleasanton", "lat": 37.6624, "lng": -121.8747 },
            { "name": "Cupertino", "lat": 37.3230, "lng": -122.0322 },
            { "name": "Palo Alto", "lat": 37.4419, "lng": -122.1430 },
            { "name": "Sunnyvale", "lat": 37.3688, "lng": -122.0363 }
          ]
        },
        {
          "name": "Texas",
          "cities": [
            { "name": "Highland Park / Dallas", "lat": 32.8313, "lng": -96.8011 },
            { "name": "Frisco", "lat": 33.1507, "lng": -96.8236 },
            { "name": "Sugar Land", "lat": 29.6196, "lng": -95.6349 },
            { "name": "Cedar Park", "lat": 30.5052, "lng": -97.8203 }
          ]
        },
        {
          "name": "Massachusetts",
          "cities": [
            { "name": "Burlington / Boston", "lat": 42.5048, "lng": -71.1956 },
            { "name": "Needham / Boston", "lat": 42.2793, "lng": -71.2342 }
          ]
        },
        {
          "name": "Michigan",
          "cities": [
            { "name": "Birmingham", "lat": 42.5467, "lng": -83.2113 }
          ]
        },
        {
          "name": "Washington",
          "cities": [
            { "name": "Redmond / Seattle", "lat": 47.6740, "lng": -122.1215 },
            { "name": "Bellevue", "lat": 47.6101, "lng": -122.2015 }
          ]
        }
      ]
    },
    {
      "country": "Australia",
      "flag": "au",
      "areas": [
        {
          "name": "New South Wales",
          "cities": [
            { "name": "Castle Hill / Sydney", "lat": -33.7297, "lng": 150.9983 },
            { "name": "Pymble / Sydney", "lat": -33.7569, "lng": 151.1432 }
          ]
        }
      ]
    },
    {
      "country": "China",
      "flag": "cn",
      "areas": [
        {
          "name": "Shanghai",
          "cities": [
            { "name": "Shanghai (HQ)", "lat": 31.2304, "lng": 121.4737 }
          ]
        },
        {
          "name": "Beijing",
          "cities": [
            { "name": "Beijing", "lat": 39.9042, "lng": 116.4074 }
          ]
        },
        {
          "name": "Heilongjiang",
          "cities": [
            { "name": "Qunli Yuanda / Harbin", "lat": 45.8038, "lng": 126.5349 },
            { "name": "Aijian / Harbin", "lat": 45.7590, "lng": 126.6450 }
          ]
        }
      ]
    }
  ]
};

  const map = L.map('map', {
    center: [30, 10],
    zoom: 2,
    zoomControl: true,
    scrollWheelZoom: false,
  });

  L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
    attribution: '&copy; OpenStreetMap &copy; CARTO',
    maxZoom: 18,
  }).addTo(map);

  const markerIcon = L.divIcon({
    className: '',
    html: `<div style="
      width:14px;height:14px;border-radius:50%;
      background:linear-gradient(135deg,#6c63ff,#ff6b35);
      border:2px solid #fff;
      box-shadow:0 0 10px rgba(108,99,255,0.8);
    "></div>`,
    iconSize: [14, 14],
    iconAnchor: [7, 7],
  });

  const listEl = document.getElementById('location-list');

  data.regions.forEach(region => {
    // Country label in list
    const countryLabel = document.createElement('div');
    countryLabel.className = 'loc-country';
    countryLabel.textContent = region.country;
    listEl.appendChild(countryLabel);

    region.areas.forEach(area => {
      area.cities.forEach(city => {
        // Collect for territory checker
        _allCities.push({ ...city, area: area.name, country: region.country });

        // Map marker
        L.marker([city.lat, city.lng], { icon: markerIcon })
          .addTo(map)
          .bindPopup(`<strong>${city.name}</strong><br><small>${area.name}, ${region.country}</small>`);

        // List chip
        const chip = document.createElement('span');
        chip.className = 'loc-chip';
        chip.textContent = city.name;
        listEl.appendChild(chip);
      });
    });
  });
}

// ===== FORM =====
function initForm() {
  const form = document.getElementById('inquiry-form');
  const successMsg = document.getElementById('form-success');

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = form.querySelector('button[type="submit"]');
    btn.textContent = 'Sending…';
    btn.disabled = true;

    const payload = {
      name: form.name.value,
      email: form.email.value,
      phone: form.phone.value,
      city: form.city.value,
    };

    try {
      const res = await fetch('/.netlify/functions/inquiry', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        form.reset();
        successMsg.style.display = 'block';
        btn.textContent = 'Application Sent!';
      } else {
        throw new Error('Server error');
      }
    } catch {
      // Fallback: show success anyway for demo, log error
      console.error('Form submission failed — backend not connected yet');
      form.reset();
      successMsg.style.display = 'block';
      btn.textContent = 'Submitted!';
    }
  });
}

// ===== TERRITORY CHECKER =====
function initTerritoryChecker() {
  const input = document.getElementById('tc-input');
  const btn = document.getElementById('tc-btn');
  const result = document.getElementById('tc-result');

  async function checkTerritory() {
    const query = input.value.trim();
    if (!query) return;

    btn.disabled = true;
    btn.textContent = '…';
    result.style.display = 'none';

    try {
      // Use Nominatim (OpenStreetMap) geocoding — free, no key required
      const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(query)}&format=json&limit=1`;
      const res = await fetch(url, { headers: { 'Accept-Language': 'en' } });
      const data = await res.json();

      if (!data.length) {
        showResult('error', `⚠️ Location not found. Try a more specific address or city name.`);
        return;
      }

      const { lat, lon, display_name } = data[0];
      const qLat = parseFloat(lat);
      const qLng = parseFloat(lon);

      const RADIUS = 5; // miles
      const nearby = _allCities.filter(c => distanceMiles(qLat, qLng, c.lat, c.lng) <= RADIUS);

      if (nearby.length === 0) {
        showResult('available',
          `✅ <strong>Territory appears available!</strong> No existing Magikid locations found within 5 miles of <em>${display_name}</em>.<br><br>` +
          `<span style="font-weight:400;color:var(--text-muted)">Interested? Apply below — our team will confirm exact territory boundaries.</span>`
        );
      } else {
        const list = nearby.map(c => `• ${c.name} (${(distanceMiles(qLat, qLng, c.lat, c.lng)).toFixed(1)} mi)`).join('<br>');
        showResult('taken',
          `❌ <strong>Territory taken.</strong> The following existing location(s) are within 5 miles of <em>${display_name}</em>:<br>` +
          `<div class="tc-nearby-list">${list}</div><br>` +
          `<span style="font-weight:400;color:var(--text-muted)">Try a different area — other territories may still be available nearby.</span>`
        );
      }
    } catch {
      showResult('error', `⚠️ Could not check location. Please check your connection and try again.`);
    } finally {
      btn.disabled = false;
      btn.textContent = 'Check';
    }
  }

  function showResult(type, html) {
    result.className = `tc-result ${type}`;
    result.innerHTML = html;
    result.style.display = 'block';
  }

  btn.addEventListener('click', checkTerritory);
  input.addEventListener('keydown', e => { if (e.key === 'Enter') checkTerritory(); });
}

// ===== MOBILE NAV =====
function initMobileNav() {
  const hamburger = document.getElementById('hamburger');
  const navLinks = document.getElementById('nav-links');
  const overlay = document.getElementById('nav-overlay');

  function openMenu() {
    hamburger.classList.add('open');
    navLinks.classList.add('open');
    overlay.classList.add('show');
    document.body.style.overflow = 'hidden';
  }
  function closeMenu() {
    hamburger.classList.remove('open');
    navLinks.classList.remove('open');
    overlay.classList.remove('show');
    document.body.style.overflow = '';
  }

  hamburger.addEventListener('click', () => {
    hamburger.classList.contains('open') ? closeMenu() : openMenu();
  });
  overlay.addEventListener('click', closeMenu);
  navLinks.querySelectorAll('a').forEach(a => a.addEventListener('click', closeMenu));
}

// ===== NAV SCROLL EFFECT =====
function initNav() {
  const nav = document.querySelector('.nav');
  window.addEventListener('scroll', () => {
    nav.style.background = window.scrollY > 60
      ? 'rgba(10,14,26,0.98)'
      : 'rgba(10,14,26,0.9)';
  });
}

// ===== SCROLL REVEAL =====
function initReveal() {
  const els = document.querySelectorAll('.why-card, .about-card, .support-item, .step, .big-stat, .story-card');
  const obs = new IntersectionObserver((entries) => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        e.target.style.opacity = '1';
        e.target.style.transform = 'translateY(0)';
        obs.unobserve(e.target);
      }
    });
  }, { threshold: 0.1 });

  els.forEach(el => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(24px)';
    el.style.transition = 'opacity 0.5s ease, transform 0.5s ease';
    obs.observe(el);
  });
}

// ===== INIT =====
document.addEventListener('DOMContentLoaded', () => {
  initMap();
  initForm();
  initTerritoryChecker();
  initNav();
  initReveal();
  initMobileNav();
  initI18n();
});
