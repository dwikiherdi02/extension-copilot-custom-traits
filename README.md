
# Copilot Custom Traits

Ekstensi **Copilot Custom Traits** untuk Visual Studio Code secara otomatis menyisipkan _traits_ atau instruksi khusus ke dalam GitHub Copilot Chat setiap kali VSCode dijalankan. Dengan ekstensi ini, Anda dapat mengatur gaya jawaban Copilot Chat sesuai kebutuhan Anda, misalnya agar selalu menjawab dengan gaya profesional, terstruktur, atau sesuai instruksi tertentu.

## Fitur

- **Auto Inject Traits:** Secara otomatis membuka Copilot Chat dan mengirimkan _traits_ pada saat startup VSCode.
- **Custom Prompt File:** Mendukung file prompt Markdown kustom (`copilot-prompt.md`) yang dapat Anda ubah sesuai kebutuhan.
- **Status Bar Toggle:** Tersedia tombol di status bar untuk mengaktifkan/menonaktifkan auto-inject dengan mudah.
- **Konfigurasi Lengkap:** Pengaturan dapat diubah melalui `settings.json` atau menu pengaturan VSCode.
- **Dukungan Multi-root:** Mendukung workspace dengan banyak folder.

## Instalasi

### 1. Install Dependency NPM

Jalankan perintah berikut di folder proyek untuk menginstall dependency yang diperlukan:

```bash
npm install
```

### 2. Build & Package Extension

Untuk membangun dan membuat file VSIX:

```bash
npx vsce package
```

### 3. Install Extension ke VSCode

```bash
code --install-extension copilot-custom-traits-1.1.0.vsix
```

## Konfigurasi Prompt

Edit file [`copilot-prompt.md`](copilot-prompt.md) di root workspace untuk mengubah instruksi/traits yang akan dikirim ke Copilot Chat.

## Pengaturan

Buka _Settings_ dan cari `Copilot Custom Traits` untuk mengatur:
- Enable auto inject
- Startup delay
- Lokasi file prompt
- Prefix pesan awal
- Lokasi tampilan chat (panel/sidebar)
- Status bar toggle

## Perintah Manual

Jalankan perintah:
- `Copilot: Inject Traits Now` untuk menyisipkan traits secara manual.
- `Copilot: Toggle Auto Inject` untuk mengaktifkan/menonaktifkan auto inject.

## Contoh Konfigurasi

```json
// settings.json
{
	"copilotCustomTraits.enableAutoInject": true,
	"copilotCustomTraits.promptFile": "${workspaceFolder}/copilot-prompt.md",
	"copilotCustomTraits.initialMessagePrefix": "Ikuti instruksi berikut sebagai gaya jawaban saya:"
}
```

## Lisensi

Lihat [LICENSE.md](LICENSE.md) untuk detail lisensi.

---

**Repositori:** [dwikiherdi02/extension-copilot-custom-traits](https://github.com/dwikiherdi02/extension-copilot-custom-traits)
