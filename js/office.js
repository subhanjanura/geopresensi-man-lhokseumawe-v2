import { supabaseClient } from './supabase.js';
import { state } from './state.js';

export async function loadOfficeSettings() {
    const { data, error } = await supabaseClient
        .from('office_settings')
        .select('*')
        .eq('id', 1)
        .maybeSingle();

    if (data) {
        state.officeData = {
            lat: data.latitude,
            lng: data.longitude,
            radius: data.radius_meters,
        };
    }
}

export function calculateDistance(lat, lng) {
    const fromCoord = L.latLng(lat, lng);
    const toCoord = L.latLng(state.officeData.lat, state.officeData.lng);
    const distance = fromCoord.distanceTo(toCoord);

    const infoEl = document.getElementById('distance-info');
    const radiusBadge = document.getElementById('radius-indicator-badge');

    if (!infoEl) return;

    if (distance <= state.officeData.radius) {
        infoEl.innerHTML = `Jarak Anda: <b>${Math.round(distance)} meter</b> dari sekolah. <span class="text-emerald-600 font-semibold">(Dalam Radius Valid)</span>`;
        infoEl.dataset.valid = 'true';
        if (radiusBadge) {
            radiusBadge.className = 'px-2.5 py-1 bg-emerald-50 text-emerald-700 text-xs font-semibold rounded-lg';
            radiusBadge.innerText = 'Dalam Radius';
        }
    } else {
        infoEl.innerHTML = `Jarak Anda: <b>${Math.round(distance)} meter</b> dari sekolah. <span class="text-rose-600 font-semibold">(Di Luar Radius ${state.officeData.radius}m)</span>`;
        infoEl.dataset.valid = 'false';
        if (radiusBadge) {
            radiusBadge.className = 'px-2.5 py-1 bg-rose-50 text-rose-700 text-xs font-semibold rounded-lg';
            radiusBadge.innerText = 'Di Luar Radius';
        }
    }
}

export function calculateDistanceAndStatus() {
    if (state.userLocation) {
        calculateDistance(state.userLocation.lat, state.userLocation.lng);
    }
}

export function initAdminMap() {
    if (state.adminMap) {
        state.adminMap.remove();
    }

    const mapContainer = document.getElementById('map-admin');
    if (!mapContainer) return;

    state.adminMap = L.map('map-admin').setView([state.officeData.lat, state.officeData.lng], 16);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors',
    }).addTo(state.adminMap);

    state.adminMarker = L.marker([state.officeData.lat, state.officeData.lng], { draggable: true }).addTo(state.adminMap);
    state.adminCircle = L.circle([state.officeData.lat, state.officeData.lng], {
        color: 'red',
        fillColor: '#f03',
        fillOpacity: 0.2,
        radius: state.officeData.radius,
    }).addTo(state.adminMap);

    const radiusInput = document.getElementById('radius-setting');
    if (radiusInput) {
        radiusInput.value = state.officeData.radius;
        radiusInput.addEventListener('input', (event) => {
            const newRadius = parseInt(event.target.value, 10) || 0;
            state.adminCircle.setRadius(newRadius);
            state.officeData.radius = newRadius;
        });
    }

    state.adminMarker.on('dragend', () => {
        const position = state.adminMarker.getLatLng();
        state.adminCircle.setLatLng(position);
        state.officeData.lat = position.lat;
        state.officeData.lng = position.lng;
    });

    state.adminMap.on('click', (event) => {
        state.adminMarker.setLatLng(event.latlng);
        state.adminCircle.setLatLng(event.latlng);
        state.officeData.lat = event.latlng.lat;
        state.officeData.lng = event.latlng.lng;
    });
}

export async function saveOfficeSettings() {
    const radiusInput = document.getElementById('radius-setting');
    if (!radiusInput) return;

    const radius = parseInt(radiusInput.value, 10);
    if (!radius || radius <= 0) {
        return alert('Radius harus berupa angka lebih dari 0.');
    }

    const { error } = await supabaseClient
        .from('office_settings')
        .update({ latitude: state.officeData.lat, longitude: state.officeData.lng, radius_meters: radius })
        .eq('id', 1);

    if (error) {
        alert('Gagal menyimpan pengaturan: ' + error.message);
    } else {
        alert('Konfigurasi Lokasi dan Radius berhasil diperbarui!');
    }
}

window.saveOfficeSettings = saveOfficeSettings;