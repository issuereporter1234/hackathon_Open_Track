const shoppingList = document.getElementById('shoppingList');
const addForm = document.getElementById('addForm');
const itemInput = document.getElementById('itemInput');
const clearAllBtn = document.getElementById('clearAllBtn');
const countText = document.getElementById('countText');
const holdThresholdText = document.getElementById('holdThresholdText');

// Device ID for multi-device sync (phone vs glasses)
function generateDeviceId() {
  return 'dev_' + Math.random().toString(36).substr(2, 9);
}
const deviceId = sessionStorage.getItem('rbDeviceId') || generateDeviceId();
sessionStorage.setItem('rbDeviceId', deviceId);

let items = JSON.parse(localStorage.getItem('rbMetaShopping')) || [];
let holdThreshold = parseInt(localStorage.getItem('rbHoldThreshold')) || 1200;
let ws = null;
let bc = null; // BroadcastChannel for cross-tab sync

function saveItems() {
  localStorage.setItem('rbMetaShopping', JSON.stringify(items));
  // Broadcast change to other tabs/glasses
  broadcastChange({ action: 'itemsUpdated', items });
}

function setHoldThreshold(ms) {
  const n = Number(ms) || holdThreshold;
  holdThreshold = n;
  localStorage.setItem('rbHoldThreshold', holdThreshold);
  updateHoldUI();
  broadcastChange({ action: 'holdThresholdChanged', holdThreshold });
}

function updateHoldUI() {
  const deviceLabel = deviceId.substr(0, 7); // Short device ID for display
  if (holdThresholdText) holdThresholdText.textContent = `Hold: ${holdThreshold}ms (${deviceLabel})`;
}

function tryParse(s) {
  try { return JSON.parse(s); } catch (e) { return null; }
}

function renderItems() {
  shoppingList.innerHTML = '';

  if (items.length === 0) {
    shoppingList.innerHTML = '<li class="shopping-item"><span>List is empty. Add the first item.</span></li>';
  } else {
    items.forEach((item, index) => {
      const listItem = document.createElement('li');
      listItem.className = 'shopping-item';

      const label = document.createElement('span');
      label.textContent = item.done ? `✅ ${item.text}` : item.text;
      if (item.done) label.classList.add('done');

      // Hold-to-check: pointer events
      let holdTimer = null;
      label.addEventListener('pointerdown', (ev) => {
        holdTimer = setTimeout(() => {
          items[index].done = !items[index].done;
          saveItems();
          renderItems();
        }, holdThreshold);
      });
      label.addEventListener('pointerup', () => {
        if (holdTimer) { clearTimeout(holdTimer); holdTimer = null; }
      });
      label.addEventListener('pointerleave', () => {
        if (holdTimer) { clearTimeout(holdTimer); holdTimer = null; }
      });

      const actions = document.createElement('div');
      actions.className = 'item-actions';

      const toggleBtn = document.createElement('button');
      toggleBtn.textContent = item.done ? 'Undo' : 'Done';
      toggleBtn.addEventListener('click', () => {
        items[index].done = !items[index].done;
        saveItems();
        renderItems();
      });

      const deleteBtn = document.createElement('button');
      deleteBtn.textContent = 'Delete';
      deleteBtn.addEventListener('click', () => {
        items.splice(index, 1);
        saveItems();
        renderItems();
      });

      actions.append(toggleBtn, deleteBtn);
      listItem.append(label, actions);
      shoppingList.appendChild(listItem);
    });
  }

  countText.textContent = `${items.length} item${items.length === 1 ? '' : 's'}`;
}

addForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const text = itemInput.value.trim();
  if (!text) return;
  items.push({ text, done: false });
  itemInput.value = '';
  saveItems();
  renderItems();
});

clearAllBtn.addEventListener('click', () => {
  if (!items.length) return;
  if (confirm('Are you sure you want to clear the entire list?')) {
    items = [];
    saveItems();
    renderItems();
  }
});

// Broadcast updates to other tabs/glasses via BroadcastChannel
function broadcastChange(message) {
  if (bc) {
    bc.postMessage({ ...message, deviceId, timestamp: Date.now() });
  }
}

// Initialize BroadcastChannel for cross-tab/cross-device sync
function initBroadcastChannel() {
  try {
    bc = new BroadcastChannel('rb-shopping-list');
    bc.addEventListener('message', (event) => {
      const { action, items: remoteItems, holdThreshold: remoteThreshold } = event.data;
      
      // Only sync if message is from different device
      if (event.data.deviceId === deviceId) return;
      
      if (action === 'itemsUpdated' && remoteItems) {
        // Merge strategy: prefer remote if newer
        items = remoteItems;
        renderItems();
      }
      if (action === 'holdThresholdChanged' && remoteThreshold) {
        setHoldThreshold(remoteThreshold);
      }
    });
  } catch (e) {
    console.log('BroadcastChannel not supported, falling back to postMessage/WebSocket');
  }
}
initBroadcastChannel();

// Receive events via window.postMessage (useful for webview integration on glasses)
window.addEventListener('message', (event) => {
  const data = (typeof event.data === 'string') ? tryParse(event.data) : event.data;
  if (!data) return;
  if (data.action === 'setHoldThreshold' && data.value != null) {
    setHoldThreshold(data.value);
    broadcastChange({ action: 'holdThresholdChanged', holdThreshold });
  }
  if (data.action === 'itemsUpdated' && data.items) {
    items = data.items;
    saveItems();
    renderItems();
  }
});

// WebSocket fallback: for cross-device sync (phone ↔ glasses over network)
function initWebSocket() {
  try {
    ws = new WebSocket('ws://localhost:8765');
    ws.addEventListener('open', () => { console.log('WebSocket connected'); });
    ws.addEventListener('message', (ev) => {
      const data = tryParse(ev.data);
      if (data && data.action === 'setHoldThreshold') setHoldThreshold(data.value);
      if (data && data.action === 'itemsSync') {
        items = data.items || items;
        renderItems();
      }
    });
    ws.addEventListener('close', () => { setTimeout(initWebSocket, 2000); });
    ws.addEventListener('error', () => {});
  } catch (e) {}
}
initWebSocket();

updateHoldUI();
renderItems();
