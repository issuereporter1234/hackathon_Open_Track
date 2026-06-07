# Ray-Ban Meta Shopping List

This project is built for the Hackathon Start Hack challenge and is called **Open Track**.

A dual-device shopping list app: **Phone** (logic & data) manages the list, **Glasses** (webview) displays and interacts with items.

## Architecture

- **Phone:** Hosts the main list logic, runs on GitHub Pages (`https://issuereporter1234.github.io/hackathon_Open_Track/`)
- **Glasses (WebView):** Displays UI, communicates with phone via `postMessage` or local bridge
- **Storage:** `localStorage` for items on each device, with device ID for synchronization

## Usage

### On Phone
- Open: `https://issuereporter1234.github.io/hackathon_Open_Track/`
- This is the primary device for managing your shopping list
- Add items, mark them done, or delete them

### On Ray-Ban Meta Glasses
- Open the same URL in the WebView or integrate via native app bridge
- View items and interact with them (hold to check, or tap "Done" button)
- Changes sync automatically between phone and glasses via:
  - **Broadcast Channel** (same device, multiple tabs/webviews)
  - **`postMessage`** (webview ↔ native integration)
  - **WebSocket** (future: network sync)

## How It Works

### Storage
- Each device has its own `localStorage` with unique device ID
- Items are stored locally and synced across devices

### Device Sync
1. **Broadcast Channel** — communicates between phone and glasses on the same device (tabs, webviews)
2. **`postMessage`** — for native app ↔ webview integration on glasses
3. **WebSocket** (optional) — can be added for network-based sync

### Adding Custom Sync

To send items from glasses to phone or vice versa:

```javascript
// From glasses native app or webview
window.postMessage({ 
  action: 'itemsUpdated', 
  items: [...] 
}, '*');

// Or via BroadcastChannel
const channel = new BroadcastChannel('rb-shopping-list');
channel.postMessage({ action: 'itemsUpdated', items: [...] });
```

## Features

- ✅ Add/remove shopping items
- ✅ Mark items as done (hold for customizable time, or tap "Done" button)
- ✅ Persistent storage (`localStorage`)
- ✅ Responsive UI for glasses/phone
- ✅ Hold threshold adjustable via `postMessage` events
- 🔄 Multi-device sync (pending: Broadcast Channel or WebSocket)

## File Structure

```
├── index.html         # UI (shared by phone and glasses)
├── app.js            # Logic + event handlers
├── styles.css        # Styling
├── README.md         # This file
└── .github/
    └── workflows/
        └── deploy.yml # GitHub Pages auto-deploy
```

## Development

To work locally:

```bash
# Start a simple HTTP server
python3 -m http.server 8000

# Open http://localhost:8000 in browser
# Changes auto-deploy to GitHub Pages via CI/CD workflow
```

## Next Steps (Optional)

- [ ] Improve multi-device sync (cross-phone communication via WebSocket)
- [ ] Add voice commands for glasses integration
- [ ] Implement real-time notifications when items are checked
- [ ] Add categories/groups for shopping items
- [ ] Create native Ray-Ban Meta app that bridges to this web app
