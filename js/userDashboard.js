import { supabaseClient } from './supabase.js';
import { state } from './state.js';
import { loadOfficeSettings, calculateDistanceAndStatus } from './office.js';
import { formatDateID } from './utils.js';

export function initUserDashboard() {
    if (state.userMap) {
        state.userMap.remove();
    }

    if (!navigator.geolocation) {
        return alert('Browser Anda tidak mendukung Geolocation.');
    }

    navigator.geolocation.getCurrentPosition((pos) => {
        state.userLocation = { lat: pos.coords.latitude, lng: pos.coords.longitude };

        state.userMap = L.map('user-map').setView([state.userLocation.lat, state.userLocation.lng], 17);
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '&copy; OpenStreetMap contributors',
        }).addTo(state.userMap);

        state.userMarker = L.marker([state.userLocation.lat, state.userLocation.lng]).addTo(state.userMap)
            .bindPopup('Posisi Anda')
            .openPopup();

        calculateDistanceAndStatus();
    }, (err) => {
        alert('Gagal mendeteksi lokasi GPS: ' + err.message);
    }, { enableHighAccuracy: true });
}

export async function checkTodayAttendance() {
    if (!state.currentProfile) return;

    const dateStr = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Jakarta' });
    const { data, error } = await supabaseClient
        .from('attendance_logs')
        .select('*')
        .eq('user_id', state.currentProfile.id)
        .eq('date', dateStr)
        .maybeSingle();

    const statusTextEl = document.getElementById('current-status-text');
    const badgeContainer = document.getElementById('status-badge-container');
    const btnIn = document.getElementById('btn-clock-in');
    const btnOut = document.getElementById('btn-clock-out');

    if (data) {
        if (data.time_in) {
            if (btnIn) {
                btnIn.disabled = true;
                btnIn.classList.add('opacity-50', 'cursor-not-allowed');
            }
            const timeInFormat = new Date(data.time_in).toLocaleTimeString('id-ID', { timeZone: 'Asia/Jakarta' });
            if (statusTextEl) statusTextEl.innerText = `Sudah Clock In pada jam ${timeInFormat}`;
            if (badgeContainer) {
                badgeContainer.className = 'inline-block px-3 py-1 bg-blue-50 text-blue-700 text-xs font-semibold rounded-full mb-3';
                badgeContainer.innerText = 'Sudah Masuk';
            }
        }

        if (data.time_out) {
            if (btnOut) {
                btnOut.disabled = true;
                btnOut.classList.add('opacity-50', 'cursor-not-allowed');
            }
            const timeOutFormat = new Date(data.time_out).toLocaleTimeString('id-ID', { timeZone: 'Asia/Jakarta' });
            if (statusTextEl) statusTextEl.innerText = `Selesai Presensi Hari Ini (${timeOutFormat})`;
            if (badgeContainer) {
                badgeContainer.className = 'inline-block px-3 py-1 bg-emerald-50 text-emerald-700 text-xs font-semibold rounded-full mb-3';
                badgeContainer.innerText = 'Selesai Hari Ini';
            }
        } else if (data.time_in) {
            if (btnOut) {
                btnOut.disabled = false;
                btnOut.classList.remove('opacity-50', 'cursor-not-allowed');
            }
        }
    } else {
        if (statusTextEl) statusTextEl.innerText = 'Belum melakukan presensi hari ini.';
        if (badgeContainer) {
            badgeContainer.className = 'inline-block px-3 py-1 bg-amber-50 text-amber-700 text-xs font-semibold rounded-full mb-3';
            badgeContainer.innerText = 'Belum Presensi';
        }
        if (btnOut) {
            btnOut.disabled = true;
            btnOut.classList.add('opacity-50', 'cursor-not-allowed');
        }
    }
}

export async function handleClockIn() {
    const infoEl = document.getElementById('distance-info');
    if (!infoEl || infoEl.dataset.valid !== 'true') {
        return alert('Anda berada di luar radius area presensi sekolah!');
    }

    if (!state.userLocation) {
        return alert('Lokasi GPS belum ditemukan! Pastikan peta sudah memuat posisi Anda.');
    }

    const now = new Date();
    const dateStr = now.toLocaleDateString('en-CA', { timeZone: 'Asia/Jakarta' });
    const dayName = now.toLocaleDateString('id-ID', { weekday: 'long', timeZone: 'Asia/Jakarta' });
    const timeStr = now.toLocaleTimeString('id-ID', { hour12: false, timeZone: 'Asia/Jakarta' });

    if (dayName.toLowerCase() === 'minggu') {
        return alert('Hari ini libur. Presensi ditolak.');
    }

    const lateThreshold = '07:30:00';
    const status = timeStr > lateThreshold ? 'Terlambat' : 'Hadir Tepat Waktu';

    const { error } = await supabaseClient.from('attendance_logs').insert([{
        user_id: state.currentProfile.id,
        date: dateStr,
        time_in: now.toISOString(),
        lat_in: state.userLocation.lat,
        lng_in: state.userLocation.lng,
        status,
    }]);

    if (error) {
        if (error.code === '23505') alert('Anda sudah melakukan Clock-In hari ini!');
        else alert('Gagal presensi: ' + error.message);
    } else {
        alert(`Clock-In Berhasil! Status: ${status}`);
        await checkTodayAttendance();
        loadUserHistory();
    }
}

export async function handleClockOut() {
    if (!state.userLocation) return alert('Lokasi belum ditemukan!');

    const dateStr = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Jakarta' });
    const { error } = await supabaseClient.from('attendance_logs')
        .update({
            time_out: new Date().toISOString(),
            lat_out: state.userLocation.lat,
            lng_out: state.userLocation.lng,
        })
        .eq('user_id', state.currentProfile.id)
        .eq('date', dateStr);

    if (error) {
        alert('Gagal melakukan Clock Out: ' + error.message);
    } else {
        alert('Clock-Out berhasil direkam.');
        await checkTodayAttendance();
        loadUserHistory();
    }
}

export async function loadUserHistory() {
    const { data, error } = await supabaseClient.from('attendance_logs')
        .select('*')
        .eq('user_id', state.currentProfile.id)
        .order('date', { ascending: false })
        .limit(30);

    const tbody = document.getElementById('user-attendance-history');
    if (!tbody) return;

    tbody.innerHTML = '';

    if (error || !data || data.length === 0) {
        tbody.innerHTML = `<tr><td colspan="4" class="p-4 text-center text-slate-400">Belum ada riwayat presensi.</td></tr>`;
        return;
    }

    data.forEach(log => {
        const timeIn = log.time_in ? new Date(log.time_in).toLocaleTimeString('id-ID', { timeZone: 'Asia/Jakarta' }) : '-';
        const timeOut = log.time_out ? new Date(log.time_out).toLocaleTimeString('id-ID', { timeZone: 'Asia/Jakarta' }) : '-';

        const tr = document.createElement('tr');
        tr.className = 'hover:bg-slate-50 transition border-b border-slate-50';
        tr.innerHTML = `
            <td class="p-3 font-medium text-slate-800">${formatDateID(log.date)}</td>
            <td class="p-3 text-slate-600">${timeIn}</td>
            <td class="p-3 text-slate-600">${timeOut}</td>
            <td class="p-3">
                <span class="px-2.5 py-1 rounded-full text-xs font-semibold ${log.status === 'Terlambat' ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'}">
                    ${log.status || '-'}
                </span>
            </td>
        `;
        tbody.appendChild(tr);
    });
}

export async function initUserFlow() {
    await loadOfficeSettings();
    initUserDashboard();
    await checkTodayAttendance();
    await loadUserHistory();
}
