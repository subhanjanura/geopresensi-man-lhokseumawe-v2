import { supabaseClient } from './supabase.js';
import { state } from './state.js';
import { formatDateID } from './utils.js';
import { initAdminMap, saveOfficeSettings } from './office.js';

export async function initAdminDashboard() {
    initAdminMap();

    const todayStr = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Jakarta' });
    const startDateInput = document.getElementById('filter-start-date');
    const endDateInput = document.getElementById('filter-end-date');

    if (startDateInput && !startDateInput.value) startDateInput.value = todayStr;
    if (endDateInput && !endDateInput.value) endDateInput.value = todayStr;

    await loadAdminAttendance();

    const formEl = document.getElementById('add-user-form');
    if (formEl) {
        formEl.removeEventListener('submit', handleAddUser);
        formEl.addEventListener('submit', handleAddUser);
    }
}

export async function loadAdminAttendance() {
    const startDate = document.getElementById('filter-start-date').value;
    const endDate = document.getElementById('filter-end-date').value;

    let query = supabaseClient
        .from('attendance_logs')
        .select(`
            *,
            profiles:user_id (full_name, nip, role)
        `)
        .order('date', { ascending: false });

    if (startDate && endDate) {
        query = query.gte('date', startDate).lte('date', endDate);
    }

    const { data, error } = await query.limit(100);
    const tbody = document.getElementById('admin-attendance-table');
    if (!tbody) return;

    tbody.innerHTML = '';

    if (error || !data || data.length === 0) {
        tbody.innerHTML = `<tr><td colspan="6" class="p-4 text-center text-slate-400">Tidak ada data presensi pada rentang tanggal tersebut.</td></tr>`;
        return;
    }

    data.forEach(log => {
        const name = log.profiles ? log.profiles.full_name : 'Pengguna Dihapus';
        const nip = log.profiles && log.profiles.nip ? log.profiles.nip : '-';
        const role = log.profiles && log.profiles.role ? log.profiles.role.toUpperCase() : '-';
        const formattedDate = formatDateID(log.date);
        const timeIn = log.time_in ? new Date(log.time_in).toLocaleTimeString('id-ID', { timeZone: 'Asia/Jakarta' }) : '-';
        const timeOut = log.time_out ? new Date(log.time_out).toLocaleTimeString('id-ID', { timeZone: 'Asia/Jakarta' }) : '-';

        const tr = document.createElement('tr');
        tr.className = 'hover:bg-slate-50 transition border-b';
        tr.innerHTML = `
            <td class="p-3.5 font-medium text-slate-800">${name}</td>
            <td class="p-3.5">${nip}</td>
            <td class="p-3.5">${formattedDate}</td>
            <td class="p-3.5">${timeIn}</td>
            <td class="p-3.5">${timeOut}</td>
            <td class="p-3.5">
                <span class="px-2.5 py-1 rounded-full text-xs font-semibold ${role === 'GURU' ? 'bg-blue-100 text-blue-800' : 'bg-amber-100 text-amber-800'}">
                    ${role}
                </span>
            </td>
        `;
        tbody.appendChild(tr);
    });
}

export async function exportToExcel() {
    const startDate = document.getElementById('filter-start-date').value;
    const endDate = document.getElementById('filter-end-date').value;

    const { data, error } = await supabaseClient
        .from('attendance_logs')
        .select(`*, profiles:user_id (full_name, nip, role)`)
        .gte('date', startDate)
        .lte('date', endDate);

    if (error || !data || data.length === 0) {
        return alert('Tidak ada data untuk diexport pada rentang tanggal ini.');
    }

    const formattedData = data.map((item, index) => ({
        No: index + 1,
        'Nama Staf/Guru': item.profiles ? item.profiles.full_name : '-',
        'NIP/NIK': item.profiles ? item.profiles.nip : '-',
        Tanggal: formatDateID(item.date),
        'Jam Masuk': item.time_in ? new Date(item.time_in).toLocaleTimeString('id-ID', { timeZone: 'Asia/Jakarta' }) : '-',
        'Jam Pulang': item.time_out ? new Date(item.time_out).toLocaleTimeString('id-ID', { timeZone: 'Asia/Jakarta' }) : '-',
        'Guru/Tendik': item.profiles && item.profiles.role ? item.profiles.role.toUpperCase() : '-',
    }));

    const worksheet = XLSX.utils.json_to_sheet(formattedData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Rekap Presensi');
    XLSX.writeFile(workbook, `Rekap_Presensi_${startDate}_hingga_${endDate}.xlsx`);
}

export async function exportToPDF() {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();

    const startDate = document.getElementById('filter-start-date').value;
    const endDate = document.getElementById('filter-end-date').value;

    const { data, error } = await supabaseClient
        .from('attendance_logs')
        .select(`*, profiles:user_id (full_name, nip, role)`)
        .gte('date', startDate)
        .lte('date', endDate);

    if (error || !data || data.length === 0) {
        return alert('Tidak ada data untuk dicetak pada rentang tanggal ini.');
    }

    doc.setFontSize(14);
    doc.text('Laporan Presensi Kehadiran Staf & Guru', 14, 20);
    doc.setFontSize(10);
    doc.setTextColor(100);
    doc.text(`MAN Kota Lhokseumawe - Periode: ${formatDateID(startDate)} s/d ${formatDateID(endDate)}`, 14, 26);

    const tableRows = data.map((item, index) => [
        index + 1,
        item.profiles ? item.profiles.full_name : '-',
        item.profiles ? item.profiles.nip : '-',
        formatDateID(item.date),
        item.time_in ? new Date(item.time_in).toLocaleTimeString('id-ID', { timeZone: 'Asia/Jakarta' }) : '-',
        item.time_out ? new Date(item.time_out).toLocaleTimeString('id-ID', { timeZone: 'Asia/Jakarta' }) : '-',
        item.profiles && item.profiles.role ? item.profiles.role.toUpperCase() : '-',
    ]);

    doc.autoTable({
        startY: 32,
        head: [['No', 'Nama Staf / Guru', 'NIP/NIK', 'Tanggal', 'Jam Masuk', 'Jam Pulang', 'Guru/Tendik']],
        body: tableRows,
        theme: 'grid',
        headStyles: { fillColor: [30, 58, 138] },
    });

    doc.save(`Rekap_Presensi_${startDate}_hingga_${endDate}.pdf`);
}

export async function loadAdminUsers() {
    const { data, error } = await supabaseClient.from('profiles').select('*').order('full_name', { ascending: true });
    const tbody = document.getElementById('admin-user-table');
    if (!tbody) return;

    tbody.innerHTML = '';

    if (error || !data || data.length === 0) {
        tbody.innerHTML = `<tr><td colspan="4" class="p-4 text-center text-slate-400">Belum ada pengguna terdaftar.</td></tr>`;
        return;
    }

    data.forEach(user => {
        let badgeColor = 'bg-slate-100 text-slate-800';
        if (user.role === 'admin') badgeColor = 'bg-purple-100 text-purple-800';
        else if (user.role === 'guru') badgeColor = 'bg-blue-100 text-blue-800';
        else if (user.role === 'tendik') badgeColor = 'bg-amber-100 text-amber-800';

        const tr = document.createElement('tr');
        tr.className = 'hover:bg-slate-50 transition border-b border-slate-50';
        tr.innerHTML = `
            <td class="p-3.5 font-medium text-slate-800">${user.full_name || '-'}</td>
            <td class="p-3.5 text-slate-500">${user.email || '-'}</td>
            <td class="p-3.5">
                <span class="px-2.5 py-1 rounded-full text-xs font-semibold uppercase ${badgeColor}">
                    ${user.role || '-'}
                </span>
            </td>
            <td class="p-3.5 text-center space-x-2">
                <button onclick="editUser('${user.id}')" class="bg-sky-500 text-white px-3 py-1 rounded text-xs font-medium hover:bg-sky-600 transition shadow-sm">Edit</button>
                <button onclick="deleteUser('${user.id}')" class="bg-rose-500 text-white px-3 py-1 rounded text-xs font-medium hover:bg-rose-600 transition shadow-sm">Hapus</button>
            </td>
        `;
        tbody.appendChild(tr);
    });
}

window.loadAdminUsers = loadAdminUsers;

export async function deleteUser(userId) {
    if (!confirm('Apakah Anda yakin ingin menghapus pengguna ini dari tabel profil?')) return;
    const { error } = await supabaseClient.from('profiles').delete().eq('id', userId);

    if (error) alert('Gagal menghapus pengguna: ' + error.message);
    else {
        alert('Pengguna berhasil dihapus.');
        await loadAdminUsers();
    }
}

window.deleteUser = deleteUser;

export async function editUser(userId) {
    const { data, error } = await supabaseClient
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .maybeSingle();

    if (error || !data) return alert('Gagal mengambil data pengguna.');

    document.getElementById('new-name').value = data.full_name;
    document.getElementById('new-email').value = data.email || '';
    document.getElementById('new-role').value = data.role;

    const passParent = document.getElementById('new-password').parentElement;
    if (passParent) passParent.classList.add('hidden');
    document.getElementById('new-nip').value = data.nip || '';

    const form = document.getElementById('add-user-form');
    form.onsubmit = async (e) => {
        e.preventDefault();

        const { error: updateError } = await supabaseClient
            .from('profiles')
            .update({
                full_name: document.getElementById('new-name').value,
                email: document.getElementById('new-email').value,
                role: document.getElementById('new-role').value,
                nip: document.getElementById('new-nip').value,
            })
            .eq('id', userId);

        if (updateError) {
            alert('Gagal update: ' + updateError.message);
        } else {
            alert('Data berhasil diperbarui!');
            closeUserModal();
            await loadAdminUsers();
            form.onsubmit = handleAddUser;
        }
    };

    openUserModal();
}

window.editUser = editUser;

export function openUserModal() {
    const modal = document.getElementById('user-modal');
    if (modal) {
        modal.classList.remove('hidden');
        modal.classList.add('flex');
    }
}

export function closeUserModal() {
    const modal = document.getElementById('user-modal');
    if (modal) {
        modal.classList.remove('flex');
        modal.classList.add('hidden');
    }

    const passParent = document.getElementById('new-password').parentElement;
    if (passParent) passParent.classList.remove('hidden');

    const form = document.getElementById('add-user-form');
    if (form) {
        form.reset();
        form.onsubmit = handleAddUser;
    }
}

export async function handleAddUser(e) {
    e.preventDefault();

    const name = document.getElementById('new-name').value;
    const nip = document.getElementById('new-nip').value;
    const email = document.getElementById('new-email').value;
    const password = document.getElementById('new-password').value;
    const role = document.getElementById('new-role').value;

    const { error: authError } = await supabaseClient.auth.signUp({
        email,
        password,
        options: {
            data: { full_name: name, nip, role },
        },
    });

    if (authError) {
        alert('Gagal mendaftarkan pengguna: ' + authError.message);
        return;
    }

    alert('Pengguna baru berhasil ditambahkan dan otomatis tersinkronisasi!');
    closeUserModal();
    const form = document.getElementById('add-user-form');
    if (form) form.reset();
    await loadAdminUsers();
}
