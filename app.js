// API Configuration
const API_BASE = window.location.origin;

// ─── Reusable Modal Helpers ───────────────────────────────────────────────────

/**
 * positionMenu(menuEl, x, y)
 * Positions a context menu at (x, y), flipping it if it would overflow
 * any viewport edge. Call after making the menu visible (so offsetWidth/Height are known),
 * or pass estimated dimensions as fallback.
 */
function positionMenu(menuEl, x, y) {
    // Temporarily make visible off-screen to measure
    menuEl.style.visibility = 'hidden';
    menuEl.style.left = '0px';
    menuEl.style.top  = '0px';
    menuEl.classList.remove('hidden');

    const mw = menuEl.offsetWidth  || 220;
    const mh = menuEl.offsetHeight || 300;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const margin = 6; // px gap from viewport edge

    let left = x;
    let top  = y;

    // Flip horizontally if would overflow right
    if (left + mw + margin > vw) left = Math.max(margin, x - mw);
    // Flip vertically if would overflow bottom
    if (top + mh + margin > vh) top = Math.max(margin, y - mh);
    // Never go off left/top
    left = Math.max(margin, left);
    top  = Math.max(margin, top);

    menuEl.style.left = `${left}px`;
    menuEl.style.top  = `${top}px`;
    menuEl.style.visibility = '';
}

/**
 * showInputModal
 * Returns a Promise that resolves with the entered string, or null if cancelled.
 * suffix: a greyed-out fixed suffix shown after the input (e.g. '.zip')
 */
function showInputModal({ title = 'Enter a value', label = '', value = '', suffix = '', hint = '', confirmText = 'OK' } = {}) {
    return new Promise((resolve) => {
        const modal   = document.getElementById('input-modal');
        const overlay = document.getElementById('input-modal-overlay');
        const titleEl = document.getElementById('input-modal-title');
        const labelEl = document.getElementById('input-modal-label');
        const field   = document.getElementById('input-modal-field');
        const suffixEl= document.getElementById('input-modal-suffix');
        const hintEl  = document.getElementById('input-modal-hint');
        const confirmBtn = document.getElementById('input-modal-confirm');
        const cancelBtn  = document.getElementById('input-modal-cancel');
        const closeBtn   = document.getElementById('input-modal-close');

        titleEl.textContent = title;
        labelEl.textContent = label;
        field.value = value;
        confirmBtn.textContent = confirmText;

        if (suffix) {
            suffixEl.textContent = suffix;
            suffixEl.classList.remove('hidden');
        } else {
            suffixEl.classList.add('hidden');
        }

        if (hint) {
            hintEl.textContent = hint;
            hintEl.classList.remove('hidden');
        } else {
            hintEl.classList.add('hidden');
        }

        modal.classList.remove('hidden');
        field.focus();
        field.select();

        const finish = (result) => {
            modal.classList.add('hidden');
            cleanup();
            resolve(result);
        };

        const onConfirm = () => finish(field.value.trim() || null);
        const onCancel  = () => finish(null);
        const onKey     = (e) => {
            if (e.key === 'Enter') onConfirm();
            if (e.key === 'Escape') onCancel();
        };

        const cleanup = () => {
            confirmBtn.removeEventListener('click', onConfirm);
            cancelBtn.removeEventListener('click', onCancel);
            closeBtn.removeEventListener('click', onCancel);
            overlay.removeEventListener('click', onCancel);
            document.removeEventListener('keydown', onKey);
        };

        confirmBtn.addEventListener('click', onConfirm);
        cancelBtn.addEventListener('click', onCancel);
        closeBtn.addEventListener('click', onCancel);
        overlay.addEventListener('click', onCancel);
        document.addEventListener('keydown', onKey);
    });
}

/**
 * showConfirmModal({ title, message, confirmText, danger })
 * Returns a Promise that resolves with true (confirmed) or false (cancelled).
 */
function showConfirmModal({ title = 'Confirm', message = '', confirmText = 'Confirm', danger = false } = {}) {
    return new Promise((resolve) => {
        const modal   = document.getElementById('confirm-modal');
        const overlay = document.getElementById('confirm-modal-overlay');
        const titleEl = document.getElementById('confirm-modal-title');
        const msgEl   = document.getElementById('confirm-modal-message');
        const okBtn   = document.getElementById('confirm-modal-ok');
        const cancelBtn = document.getElementById('confirm-modal-cancel');
        const closeBtn  = document.getElementById('confirm-modal-close');

        titleEl.textContent = title;
        msgEl.textContent = message;
        okBtn.textContent = confirmText;
        okBtn.className = danger
            ? 'modal-btn modal-btn-danger'
            : 'modal-btn modal-btn-primary';

        modal.classList.remove('hidden');
        okBtn.focus();

        const finish = (result) => {
            modal.classList.add('hidden');
            cleanup();
            resolve(result);
        };

        const onConfirm = () => finish(true);
        const onCancel  = () => finish(false);
        const onKey     = (e) => {
            if (e.key === 'Enter') onConfirm();
            if (e.key === 'Escape') onCancel();
        };

        const cleanup = () => {
            okBtn.removeEventListener('click', onConfirm);
            cancelBtn.removeEventListener('click', onCancel);
            closeBtn.removeEventListener('click', onCancel);
            overlay.removeEventListener('click', onCancel);
            document.removeEventListener('keydown', onKey);
        };

        okBtn.addEventListener('click', onConfirm);
        cancelBtn.addEventListener('click', onCancel);
        closeBtn.addEventListener('click', onCancel);
        overlay.addEventListener('click', onCancel);
        document.addEventListener('keydown', onKey);
    });
}

/**
 * showAlertModal({ title, message })
 * Returns a Promise that resolves when dismissed.
 */
function showAlertModal({ title = 'Notice', message = '' } = {}) {
    return new Promise((resolve) => {
        const modal   = document.getElementById('alert-modal');
        const overlay = document.getElementById('alert-modal-overlay');
        const titleEl = document.getElementById('alert-modal-title');
        const msgEl   = document.getElementById('alert-modal-message');
        const okBtn   = document.getElementById('alert-modal-ok');
        const closeBtn= document.getElementById('alert-modal-close');

        titleEl.textContent = title;
        msgEl.textContent = message;

        modal.classList.remove('hidden');
        okBtn.focus();

        const finish = () => {
            modal.classList.add('hidden');
            cleanup();
            resolve();
        };

        const onKey = (e) => { if (e.key === 'Enter' || e.key === 'Escape') finish(); };

        const cleanup = () => {
            okBtn.removeEventListener('click', finish);
            closeBtn.removeEventListener('click', finish);
            overlay.removeEventListener('click', finish);
            document.removeEventListener('keydown', onKey);
        };

        okBtn.addEventListener('click', finish);
        closeBtn.addEventListener('click', finish);
        overlay.addEventListener('click', finish);
        document.addEventListener('keydown', onKey);
    });
}

// Clipboard for copy/cut/paste
let clipboard = {
    items: [],
    operation: null // 'copy' or 'cut'
};

// File type icons
const fileIcons = {
    folder: '📁',
    pdf: '📄',
    document: '📝',
    presentation: '📊',
    spreadsheet: '📈',
    text: '📝',
    image: '🖼️',
    video: '🎬',
    audio: '🎵',
    executable: '⚙️',
    archive: '🗜️',
    file: '📄',
    default: '📄'
};

const PREVIEWABLE_EXTS = new Set([
    '.txt','.md','.csv','.json','.xml','.html','.htm','.js','.ts','.css','.sh',
    '.yaml','.yml','.log','.ini','.cfg','.conf','.py','.rb','.java','.c','.cpp',
    '.h','.rs','.go','.sql','.jpg','.jpeg','.png','.gif','.webp','.svg','.bmp',
    '.ico','.pdf'
]);

function isPreviewable(item) {
    if (item.isDirectory) return false;
    const ext = item.name.includes('.') ? '.' + item.name.split('.').pop().toLowerCase() : '';
    return PREVIEWABLE_EXTS.has(ext);
}

function openItemDefault(item, windowId) {
    if (item.isDirectory) {
        navigateWindow(windowId, item.path);
    } else if (isEditable(item)) {
        openEditor(item);
    } else if (isPreviewable(item)) {
        openPreview(item);
    } else {
        downloadFile(item.path);
    }
}

// API Functions
async function fetchDirectoryContents(path) {
    try {
        const response = await fetch(`${API_BASE}/api/list?path=${encodeURIComponent(path)}`);
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        const data = await response.json();
        return data;
    } catch (error) {
        console.error('Error fetching directory:', error);
        // Return empty structure on error
        return {
            path: path,
            name: path.split('/').pop() || 'Unknown',
            items: []
        };
    }
}

async function downloadFile(filePath) {
    try {
        window.open(`${API_BASE}/api/download?path=${encodeURIComponent(filePath)}`, '_blank');
    } catch (error) {
        console.error('Error downloading file:', error);
        showAlertModal({ title: 'Download Failed', message: 'Failed to download file' });
    }
}

async function uploadFiles(dirPath, files) {
    try {
        const formData = new FormData();
        formData.append('path', dirPath);
        
        for (const file of files) {
            formData.append('files', file);
        }

        const response = await fetch(`${API_BASE}/api/upload`, {
            method: 'POST',
            body: formData
        });

        const result = await response.json();
        
        if (!response.ok) {
            throw new Error(result.error || 'Upload failed');
        }

        return result;
    } catch (error) {
        console.error('Error uploading files:', error);
        throw error;
    }
}

async function createFolder(dirPath, folderName) {
    try {
        const response = await fetch(`${API_BASE}/api/create-folder`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ path: dirPath, name: folderName })
        });

        const result = await response.json();
        
        if (!response.ok) {
            throw new Error(result.error || 'Failed to create folder');
        }

        return result;
    } catch (error) {
        console.error('Error creating folder:', error);
        throw error;
    }
}

async function renameItem(itemPath, newName) {
    try {
        const response = await fetch(`${API_BASE}/api/rename`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ path: itemPath, newName: newName })
        });

        const result = await response.json();
        
        if (!response.ok) {
            throw new Error(result.error || 'Failed to rename');
        }

        return result;
    } catch (error) {
        console.error('Error renaming:', error);
        throw error;
    }
}

async function deleteItem(itemPath) {
    try {
        const response = await fetch(`${API_BASE}/api/delete`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ path: itemPath })
        });

        const result = await response.json();
        
        if (!response.ok) {
            throw new Error(result.error || 'Failed to delete');
        }

        return result;
    } catch (error) {
        console.error('Error deleting:', error);
        throw error;
    }
}

async function copyItem(sourcePath, destPath) {
    try {
        const response = await fetch(`${API_BASE}/api/copy`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ sourcePath, destPath })
        });

        const result = await response.json();
        
        if (!response.ok) {
            throw new Error(result.error || 'Failed to copy');
        }

        return result;
    } catch (error) {
        console.error('Error copying:', error);
        throw error;
    }
}

async function moveItem(sourcePath, destPath) {
    try {
        const response = await fetch(`${API_BASE}/api/move`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ sourcePath, destPath })
        });

        const result = await response.json();
        
        if (!response.ok) {
            throw new Error(result.error || 'Failed to move');
        }

        return result;
    } catch (error) {
        console.error('Error moving:', error);
        throw error;
    }
}

async function searchFiles(query, searchPath) {
    try {
        const params = new URLSearchParams({ query });
        if (searchPath) params.append('path', searchPath);
        const response = await fetch(`${API_BASE}/api/search?${params}`);
        if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
        return await response.json();
    } catch (error) {
        console.error('Error searching:', error);
        return { query, results: [], total: 0 };
    }
}

async function previewFile(virtualPath) {
    const response = await fetch(`${API_BASE}/api/preview?path=${encodeURIComponent(virtualPath)}`);
    // Image/PDF responses are streamed — return URL instead
    const previewType = response.headers.get('X-Preview-Type');
    if (previewType === 'image-stream' || previewType === 'pdf-stream') {
        return { streamUrl: `${API_BASE}/api/preview?path=${encodeURIComponent(virtualPath)}`, previewType };
    }
    if (!response.ok) throw new Error(`Preview failed: ${response.status}`);
    return await response.json();
}

async function bulkDelete(paths) {
    const response = await fetch(`${API_BASE}/api/bulk-delete`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ paths })
    });
    return await response.json();
}

async function bulkMove(paths, destPath) {
    const response = await fetch(`${API_BASE}/api/bulk-move`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ paths, destPath })
    });
    return await response.json();
}

async function bulkCopy(paths, destPath) {
    const response = await fetch(`${API_BASE}/api/bulk-copy`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ paths, destPath })
    });
    return await response.json();
}

async function createZip(paths, destPath, archiveName) {
    const response = await fetch(`${API_BASE}/api/zip`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ paths, destPath, archiveName })
    });
    return await response.json();
}

async function extractZip(filePath, destPath) {
    const response = await fetch(`${API_BASE}/api/unzip`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ path: filePath, destPath })
    });
    return await response.json();
}

async function getPermissions(virtualPath) {
    const response = await fetch(`${API_BASE}/api/permissions?path=${encodeURIComponent(virtualPath)}`);
    return await response.json();
}

async function setPermissions(virtualPath, octal) {
    const response = await fetch(`${API_BASE}/api/permissions`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ path: virtualPath, octal })
    });
    return await response.json();
}


let windows = [];
let activeWindowId = null;
let nextWindowId = 1;
let draggedWindow = null;
let resizingWindow = null;
let dragOffset = { x: 0, y: 0 };
let snapAssist = null;
let snapTarget = null;
let currentHoverZone = null;
let contextMenu = null;
let backgroundContextMenu = null;
let contextMenuTarget = null;
let searchDebounceTimer = null;

// Initialize
// ─── Dynamic Storage Locations ────────────────────────────────────────────────
// Fetched once from /api/locations on startup. The fixed mounts (home/documents/
// downloads) are excluded because they already have dedicated sidebar entries.
// Everything else (STORAGE_1..N) is rendered dynamically so adding new drives
// to docker-compose.yml requires no code changes.

const FIXED_PATHS = new Set(['/home', '/documents', '/downloads']);
let _storageLocations = []; // [{ path, name, available }]

async function fetchAndRenderLocations() {
    try {
        const res  = await fetch(`${API_BASE}/api/locations`);
        const data = await res.json();
        _storageLocations = (data.locations || []).filter(loc => !FIXED_PATHS.has(loc.path));
    } catch (e) {
        console.error('Failed to fetch storage locations:', e);
        _storageLocations = [];
    }

    // Populate Places menu
    const container = document.getElementById('places-storage-locations');
    if (container) {
        container.innerHTML = '';
        if (_storageLocations.length === 0) {
            const empty = document.createElement('div');
            empty.className = 'menu-item';
            empty.style.opacity = '0.4';
            empty.innerHTML = '<span class="menu-icon">💾</span><span>No locations configured</span>';
            container.appendChild(empty);
        } else {
            _storageLocations.forEach(loc => {
                const el = document.createElement('div');
                el.className = 'menu-item';
                el.setAttribute('data-path', loc.path);
                el.innerHTML = `<span class="menu-icon">${loc.available ? '💾' : '⚠️'}</span><span>${loc.name}</span>`;
                if (loc.available) {
                    el.addEventListener('click', () => {
                        createWindow(loc.path);
                        document.getElementById('places-menu').classList.add('hidden');
                    });
                } else {
                    el.style.opacity = '0.4';
                    el.title = 'Path not found — check your volume mount';
                }
                container.appendChild(el);
            });
        }
    }
}

function populateWindowSidebarLocations(windowElement) {
    const list = windowElement.querySelector('.sidebar-locations-list');
    if (!list) return;
    list.innerHTML = '';
    _storageLocations.forEach(loc => {
        if (!loc.available) return;
        const el = document.createElement('div');
        el.className = 'sidebar-item';
        el.setAttribute('data-path', loc.path);
        el.innerHTML = `<span class="sidebar-icon">💾</span><span>${loc.name}</span>`;
        el.addEventListener('click', () => {
            const windowId = parseInt(windowElement.getAttribute('data-window-id'));
            navigateWindow(windowId, loc.path);
        });
        list.appendChild(el);
    });
}

document.addEventListener('DOMContentLoaded', async () => {
    // Load all server-side settings and storage locations in parallel
    await Promise.all([
        fetchSettings(),
        fetchAndRenderLocations(),
    ]);

    // Apply persisted theme immediately to avoid flash of wrong theme
    const savedTheme = _settingsCache?.theme || 'whodash';
    document.body.setAttribute('data-theme', savedTheme);
    syncHljsTheme(savedTheme);

    // Apply persisted wallpaper
    applyWallpaperToDesktop(_settingsCache || {});

    setupEventListeners();
    createWindow('/home');
});

function syncHljsTheme(theme) {
    const dark  = document.getElementById('hljs-theme-dark');
    const light = document.getElementById('hljs-theme-light');
    if (!dark || !light) return;
    if (theme === 'dark') {
        dark.disabled  = false;
        light.disabled = true;
    } else {
        dark.disabled  = true;
        light.disabled = false;
    }
    // Re-run editor highlight so colors match the new theme
    if (typeof runHighlight === 'function') runHighlight();
}

function setupEventListeners() {
    // Get snap assist widget
    snapAssist = document.getElementById('snap-assist');
    
    // Setup context menus
    setupContextMenus();

    // Setup keyboard shortcuts overlay
    setupKeyboardShortcutsOverlay();

    // Global keyboard shortcuts
    document.addEventListener('keydown', handleGlobalKeydown);

    // Phase 4 modals
    setupPreviewModal();
    setupPermissionsModal();
    setupSidebarContextMenu();
    initEditor();
    setupWallpaperModal();

    // Wallpaper menu button
    document.getElementById('wallpaper-btn')?.addEventListener('click', () => {
        document.getElementById('places-menu').classList.add('hidden');
        openWallpaperModal();
    });

    // Initialise drag-and-drop
    dndInit();
    
    // Setup snap zone mini listeners
    document.querySelectorAll('.snap-zone-mini').forEach(zone => {
        zone.addEventListener('mouseenter', (e) => {
            if (draggedWindow) {
                // Remove previous hover
                if (currentHoverZone) {
                    currentHoverZone.classList.remove('drag-over');
                }
                // Add to current
                zone.classList.add('drag-over');
                currentHoverZone = zone;
                snapTarget = zone.getAttribute('data-snap');
            }
        });
        
        zone.addEventListener('mouseleave', () => {
            zone.classList.remove('drag-over');
            if (currentHoverZone === zone) {
                currentHoverZone = null;
                snapTarget = null;
            }
        });
    });
    
    // Places button
    document.getElementById('places-button').addEventListener('click', (e) => {
        e.stopPropagation();
        const menu = document.getElementById('places-menu');
        menu.classList.toggle('hidden');
    });

    // Close places menu when clicking outside
    document.addEventListener('click', (e) => {
        const menu = document.getElementById('places-menu');
        const placesButton = document.getElementById('places-button');
        if (!menu.contains(e.target) && !placesButton.contains(e.target)) {
            menu.classList.add('hidden');
        }
    });

    // Places menu — fixed pinned items only (Home / Documents / Downloads).
    // Dynamic storage locations are rendered by fetchAndRenderLocations() and
    // wire their own click handlers there — do NOT use a blanket querySelectorAll
    // that would also catch those elements and fire createWindow() twice.
    document.querySelectorAll('#places-menu .menu-section:first-of-type .menu-item[data-path]').forEach(item => {
        item.addEventListener('click', () => {
            const path = item.getAttribute('data-path');
            createWindow(path);
            document.getElementById('places-menu').classList.add('hidden');
        });
    });

    // Theme toggle
    document.getElementById('theme-toggle').addEventListener('click', () => {
        const currentTheme = document.body.getAttribute('data-theme');
        const newTheme = currentTheme === 'whodash' ? 'dark' : 'whodash';
        document.body.setAttribute('data-theme', newTheme);
        persistSettings({ theme: newTheme });
        syncHljsTheme(newTheme);
    });

    // Keyboard shortcuts button
    const ksBtn = document.getElementById('keyboard-shortcuts-btn');
    if (ksBtn) {
        ksBtn.addEventListener('click', () => {
            document.getElementById('places-menu').classList.add('hidden');
            showKeyboardShortcutsOverlay();
        });
    }

    // Window dragging
    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
}

function createWindow(path) {
    const windowId = nextWindowId++;
    const template = document.getElementById('window-template');
    const clone = template.content.cloneNode(true);
    const windowElement = clone.querySelector('.window');

    // Set initial position (cascade windows)
    const offset = (windows.length % 5) * 30;
    windowElement.style.left = `${100 + offset}px`;
    windowElement.style.top = `${50 + offset}px`;
    windowElement.style.width = '800px';
    windowElement.style.height = '600px';

    windowElement.setAttribute('data-window-id', windowId);
    windowElement.setAttribute('data-path', path);

    // Add resize handles
    const resizeHandles = ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'];
    resizeHandles.forEach(direction => {
        const handle = document.createElement('div');
        handle.className = `resize-handle ${direction}`;
        handle.addEventListener('mousedown', (e) => startResize(e, windowId, direction));
        handle.addEventListener('dblclick', (e) => {
            e.stopPropagation();
            expandWindowOnAxis(windowId, direction);
        });
        windowElement.appendChild(handle);
    });

    // Set up window controls
    const header = windowElement.querySelector('.window-header');
    const titleElement = windowElement.querySelector('.window-title');
    const minimizeBtn = windowElement.querySelector('.minimize-btn');
    const maximizeBtn = windowElement.querySelector('.maximize-btn');
    const closeBtn = windowElement.querySelector('.close-btn');

    header.addEventListener('mousedown', (e) => {
        if (e.target === header || e.target === titleElement) {
            startDrag(e, windowId);
        }
    });

    header.addEventListener('dblclick', (e) => {
        // Ignore clicks on buttons
        if (e.target.closest('.window-controls')) return;
        toggleMaximize(windowId);
    });

    minimizeBtn.addEventListener('click', () => minimizeWindow(windowId));
    maximizeBtn.addEventListener('click', () => toggleMaximize(windowId));
    closeBtn.addEventListener('click', () => closeWindow(windowId));

    // Set up view buttons
    windowElement.querySelectorAll('.view-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const view = btn.getAttribute('data-view');
            setWindowView(windowId, view);
        });
    });

    // Set up sidebar items - Locations and Recent are static, Pinned is dynamic
    windowElement.querySelectorAll('.sidebar-item[data-path]').forEach(item => {
        item.addEventListener('click', () => {
            navigateWindow(windowId, item.getAttribute('data-path'));
        });
    });

    // Render dynamic pinned list for this window
    renderSidebarPins(windowElement, windowId);

    // Set up toolbar buttons
    const uploadBtn = windowElement.querySelector('.upload-btn');
    const newFolderBtn = windowElement.querySelector('.new-folder-btn');
    const pathBar = windowElement.querySelector('.path-bar');

    // Editable path bar — click to edit, Enter to navigate, Escape to cancel
    if (pathBar) {
        pathBar.style.cursor = 'text';
        pathBar.addEventListener('click', () => {
            const input = document.createElement('input');
            input.type = 'text';
            input.value = pathBar.textContent;
            input.style.cssText = [
                'flex:1', 'background:var(--background-solid)', 'border:1px solid var(--primary-color)',
                'padding:6px 12px', 'border-radius:4px', 'font-size:13px',
                'color:var(--text-primary)', 'font-family:inherit', 'outline:none', 'min-width:0'
            ].join(';');
            pathBar.replaceWith(input);
            input.select();
            const commit = () => {
                const newPath = input.value.trim();
                input.replaceWith(pathBar);
                if (newPath && newPath !== pathBar.textContent) {
                    navigateWindow(windowId, newPath);
                }
            };
            input.addEventListener('keydown', (e) => {
                if (e.key === 'Enter')  { e.preventDefault(); commit(); }
                if (e.key === 'Escape') { input.replaceWith(pathBar); }
            });
            input.addEventListener('blur', commit);
        });
    }

    if (uploadBtn) {
        uploadBtn.addEventListener('click', () => {
            handleUpload(windowId, path);
        });
    }

    if (newFolderBtn) {
        newFolderBtn.addEventListener('click', async () => {
            const folderName = await showInputModal({ title: 'New Folder', label: 'Folder name:', confirmText: 'Create' });
            if (folderName) {
                try {
                    await createFolder(path, folderName);
                    const windowState = windows.find(w => w.id === windowId);
                    if (windowState) await loadWindowContent(windowState.element, windowState.path);
                } catch (error) {
                    showAlertModal({ title: 'Error', message: 'Failed to create folder: ' + error.message });
                }
            }
        });
    }

    // Set up search
    const searchInput = windowElement.querySelector('.search-input');
    const searchClearBtn = windowElement.querySelector('.search-clear-btn');

    if (searchInput) {
        searchInput.addEventListener('input', () => {
            const q = searchInput.value.trim();
            searchClearBtn.classList.toggle('hidden', q.length === 0);
            clearTimeout(searchDebounceTimer);
            if (q.length === 0) {
                // Restore normal view
                const ws = windows.find(w => w.element === windowElement);
                if (ws) {
                    ws.searching = false;
                    loadWindowContent(windowElement, ws.path);
                }
            } else {
                searchDebounceTimer = setTimeout(async () => {
                    const ws = windows.find(w => w.element === windowElement);
                    if (ws) {
                        ws.searching = true;
                        ws.searchQuery = q;
                        await performSearch(windowElement, ws, q);
                    }
                }, 350);
            }
        });

        searchInput.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                searchInput.value = '';
                searchClearBtn.classList.add('hidden');
                const ws = windows.find(w => w.element === windowElement);
                if (ws) {
                    ws.searching = false;
                    loadWindowContent(windowElement, ws.path);
                }
                searchInput.blur();
            }
        });
    }

    if (searchClearBtn) {
        searchClearBtn.addEventListener('click', () => {
            searchInput.value = '';
            searchClearBtn.classList.add('hidden');
            const ws = windows.find(w => w.element === windowElement);
            if (ws) {
                ws.searching = false;
                loadWindowContent(windowElement, ws.path);
            }
        });
    }

    // Set up right-click handler for file browser
    const fileBrowser = windowElement.querySelector('.file-browser');
    fileBrowser.addEventListener('contextmenu', (e) => {
        const clickedWindow = e.target.closest('.window');

        if (clickedWindow !== windowElement) {
            return;
        }

        const isFileItem = e.target.closest('.file-item, .file-card-large, .file-card-small');
        if (!isFileItem && (e.target === fileBrowser || e.target.classList.contains('file-list') || e.target.classList.contains('file-list-header'))) {
            const windowState = windows.find(w => w.element === windowElement);
            if (windowState) {
                showBackgroundContextMenu(e, windowId, windowState.path);
            }
        }
    }, true); // Use capture phase

    // Load initial content
    loadWindowContent(windowElement, path);

    // Add to DOM and state
    document.getElementById('windows-container').appendChild(windowElement);

    // Populate the dynamic storage Locations section in this window's sidebar
    populateWindowSidebarLocations(windowElement);
        const windowState = {
        id: windowId,
        element: windowElement,
        path: path,
        view: 'details',
        minimized: false,
        maximized: false,
        history: [path],
        historyIndex: 0
    };
    
    windows.push(windowState);
    
    // Check initial sidebar visibility
    const initialWidth = parseInt(windowElement.style.width);
    updateSidebarVisibility(windowElement, initialWidth);
    
    createTaskbarButton(windowId);
    focusWindow(windowId);
}

async function loadWindowContent(windowElement, path) {
    const location = await fetchDirectoryContents(path);
    
    // Update title and path bar
    windowElement.querySelector('.window-title').textContent = location.name;
    // Path bar may be temporarily swapped to an <input> while user edits.
    // Only update the div; if absent, navigateWindow will restore it anyway.
    const pathBar = windowElement.querySelector('.path-bar');
    if (pathBar) pathBar.textContent = path;

    // Remove any existing search results banner
    const existingBanner = windowElement.querySelector('.search-results-banner');
    if (existingBanner) existingBanner.remove();

    // Update file browser
    const fileBrowser = windowElement.querySelector('.file-browser');
    const currentView = windowElement.getAttribute('data-view') || 'details';
    
    fileBrowser.className = `file-browser view-${currentView}`;
    fileBrowser.innerHTML = '';

    if (currentView === 'details') {
        renderDetailsView(fileBrowser, location.items, path);
    } else if (currentView === 'large-icons') {
        renderLargeIconsView(fileBrowser, location.items, path);
    } else if (currentView === 'small-icons') {
        renderSmallIconsView(fileBrowser, location.items, path);
    }

    // Update sidebar active highlight
    windowElement.setAttribute('data-path', path);
    updateSidebarActive(windowElement, path);

    // Wire back/forward/up nav buttons (re-bind each load to get fresh windowState)
    const windowState = windows.find(w => w.element === windowElement);
    if (windowState) {
        const backBtn = windowElement.querySelector('.back-btn');
        const forwardBtn = windowElement.querySelector('.forward-btn');
        const upBtn = windowElement.querySelector('.up-btn');

        if (backBtn) {
            backBtn.disabled = windowState.historyIndex <= 0;
            backBtn.onclick = () => { if (windowState.historyIndex > 0) { windowState.historyIndex--; windowState.path = windowState.history[windowState.historyIndex]; loadWindowContent(windowElement, windowState.path); } };
        }
        if (forwardBtn) {
            forwardBtn.disabled = windowState.historyIndex >= windowState.history.length - 1;
            forwardBtn.onclick = () => { if (windowState.historyIndex < windowState.history.length - 1) { windowState.historyIndex++; windowState.path = windowState.history[windowState.historyIndex]; loadWindowContent(windowElement, windowState.path); } };
        }
        if (upBtn) {
            const parts = path.split('/').filter(Boolean);
            upBtn.disabled = parts.length <= 1;
            upBtn.onclick = () => {
                if (parts.length > 1) {
                    const parentPath = '/' + parts.slice(0, -1).join('/');
                    navigateWindow(windowState.id, parentPath);
                }
            };
        }
    }
}

async function performSearch(windowElement, windowState, query) {
    const fileBrowser = windowElement.querySelector('.file-browser');
    fileBrowser.innerHTML = '<div style="padding:24px;color:var(--text-secondary);text-align:center;">🔍 Searching...</div>';

    // Remove old banner
    const existingBanner = windowElement.querySelector('.search-results-banner');
    if (existingBanner) existingBanner.remove();

    const data = await searchFiles(query, windowState.path);

    // Insert search results banner
    const banner = document.createElement('div');
    banner.className = 'search-results-banner';
    banner.innerHTML = `<span>🔍 Search results for "<strong>${escapeHtml(query)}</strong>" — ${data.total} item${data.total !== 1 ? 's' : ''} found</span><button class="search-clear-result-btn">✕ Clear Search</button>`;
    banner.querySelector('.search-clear-result-btn').addEventListener('click', () => {
        windowElement.querySelector('.search-input').value = '';
        windowElement.querySelector('.search-clear-btn').classList.add('hidden');
        windowState.searching = false;
        loadWindowContent(windowElement, windowState.path);
    });

    // Insert banner above file browser inside window-content
    const windowContent = windowElement.querySelector('.window-content');
    windowContent.insertBefore(banner, fileBrowser);

    // Render results
    const currentView = windowElement.getAttribute('data-view') || 'details';
    fileBrowser.className = `file-browser view-${currentView}`;
    fileBrowser.innerHTML = '';

    if (data.results.length === 0) {
        fileBrowser.innerHTML = `<div style="padding:48px;color:var(--text-secondary);text-align:center;font-size:14px;">No files or folders matching "<strong>${escapeHtml(query)}</strong>"</div>`;
        return;
    }

    if (currentView === 'details') {
        renderDetailsView(fileBrowser, data.results, windowState.path);
    } else if (currentView === 'large-icons') {
        renderLargeIconsView(fileBrowser, data.results, windowState.path);
    } else if (currentView === 'small-icons') {
        renderSmallIconsView(fileBrowser, data.results, windowState.path);
    }
}

function escapeHtml(str) {
    return str.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

function renderDetailsView(container, items, currentPath) {
    const list = document.createElement('div');
    list.className = 'file-list';

    // Header
    const header = document.createElement('div');
    header.className = 'file-list-header';
    header.innerHTML = `
        <div>Name</div>
        <div>Size</div>
        <div>Type</div>
        <div>Owner</div>
        <div>Modified</div>
    `;
    list.appendChild(header);

    // Items
    items.forEach(item => {
        const fileItem = document.createElement('div');
        fileItem.className = 'file-item';
        fileItem.setAttribute('draggable', 'true');
        fileItem.innerHTML = `
            <div class="file-name">
                <span class="file-icon">${fileIcons[item.type] || fileIcons.default}</span>
                <span>${item.name}</span>
            </div>
            <div class="file-size">${item.size}</div>
            <div class="file-type">${item.type}</div>
            <div class="file-owner">${item.owner || '—'}</div>
            <div class="file-modified">${item.modified}</div>
        `;

        fileItem.addEventListener('click', (e) => {
            if (!e.ctrlKey) {
                container.querySelectorAll('.file-item').forEach(el => el.classList.remove('selected'));
            }
            fileItem.classList.toggle('selected');
        });

        fileItem._itemData = item;

        fileItem.addEventListener('dblclick', () => {
            const windowElement = container.closest('.window');
            const windowId = parseInt(windowElement.getAttribute('data-window-id'));
            openItemDefault(item, windowId);
        });

        fileItem.addEventListener('contextmenu', (e) => {
            e.stopPropagation();
            e.preventDefault();
            const windowElement = container.closest('.window');
            const windowId = parseInt(windowElement.getAttribute('data-window-id'));
            showContextMenu(e, { ...item, windowId });
        });

        list.appendChild(fileItem);
    });

    container.appendChild(list);
}

function renderLargeIconsView(container, items, currentPath) {
    items.forEach(item => {
        const card = document.createElement('div');
        card.className = 'file-card-large';
        card.setAttribute('draggable', 'true');
        card.innerHTML = `
            <div class="file-icon">${fileIcons[item.type] || fileIcons.default}</div>
            <div class="file-name">${item.name}</div>
        `;

        card.addEventListener('click', (e) => {
            if (!e.ctrlKey) {
                container.querySelectorAll('.file-card-large').forEach(el => el.classList.remove('selected'));
            }
            card.classList.toggle('selected');
        });

        card._itemData = item;

        card.addEventListener('dblclick', () => {
            const windowElement = container.closest('.window');
            const windowId = parseInt(windowElement.getAttribute('data-window-id'));
            openItemDefault(item, windowId);
        });

        card.addEventListener('contextmenu', (e) => {
            e.stopPropagation();
            e.preventDefault();
            const windowElement = container.closest('.window');
            const windowId = parseInt(windowElement.getAttribute('data-window-id'));
            showContextMenu(e, { ...item, windowId });
        });

        container.appendChild(card);
    });
}

function renderSmallIconsView(container, items, currentPath) {
    items.forEach(item => {
        const card = document.createElement('div');
        card.className = 'file-card-small';
        card.setAttribute('draggable', 'true');
        card.innerHTML = `
            <div class="file-icon">${fileIcons[item.type] || fileIcons.default}</div>
            <div class="file-name">${item.name}</div>
        `;

        card.addEventListener('click', (e) => {
            if (!e.ctrlKey) {
                container.querySelectorAll('.file-card-small').forEach(el => el.classList.remove('selected'));
            }
            card.classList.toggle('selected');
        });

        card._itemData = item;

        card.addEventListener('dblclick', () => {
            const windowElement = container.closest('.window');
            const windowId = parseInt(windowElement.getAttribute('data-window-id'));
            openItemDefault(item, windowId);
        });

        card.addEventListener('contextmenu', (e) => {
            e.stopPropagation();
            const windowElement = container.closest('.window');
            const windowId = parseInt(windowElement.getAttribute('data-window-id'));
            showContextMenu(e, { ...item, windowId });
        });

        container.appendChild(card);
    });
}

function setWindowView(windowId, view) {
    const windowState = windows.find(w => w.id === windowId);
    if (!windowState) return;

    windowState.view = view;
    windowState.element.setAttribute('data-view', view);

    // Update active view button
    windowState.element.querySelectorAll('.view-btn').forEach(btn => {
        btn.classList.toggle('active', btn.getAttribute('data-view') === view);
    });

    // Reload content with new view
    loadWindowContent(windowState.element, windowState.path);
}

function navigateWindow(windowId, path) {
    const windowState = windows.find(w => w.id === windowId);
    if (!windowState) return;

    windowState.path = path;
    windowState.history = windowState.history.slice(0, windowState.historyIndex + 1);
    windowState.history.push(path);
    windowState.historyIndex = windowState.history.length - 1;

    loadWindowContent(windowState.element, path);
}

function createTaskbarButton(windowId) {
    const windowState = windows.find(w => w.id === windowId);
    if (!windowState) return;

    const button = document.createElement('button');
    button.className = 'window-taskbar-btn';
    button.setAttribute('data-window-id', windowId);
    
    // Get the name from the path
    const pathParts = windowState.path.split('/').filter(p => p);
    const name = pathParts.length > 0 ? pathParts[pathParts.length - 1] : 'Home';
    button.textContent = name.charAt(0).toUpperCase() + name.slice(1);

    button.addEventListener('click', () => {
        if (windowState.minimized) {
            minimizeWindow(windowId);
        } else if (activeWindowId === windowId) {
            minimizeWindow(windowId);
        } else {
            focusWindow(windowId);
        }
    });

    document.getElementById('window-buttons').appendChild(button);
    updateTaskbarWidth();
}

function updateTaskbarWidth() {
    // Taskbar will automatically expand with flexbox
}

function focusWindow(windowId) {
    activeWindowId = windowId;
    
    // Blur the editor if it was active
    const editorPanel = document.getElementById('editor-panel');
    if (editorPanel) editorPanel.classList.remove('editor-focused');
    const editorBtn = document.getElementById('editor-taskbar-btn');
    if (editorBtn) editorBtn.classList.remove('active');

    windows.forEach(w => {
        w.element.style.zIndex = w.id === windowId ? '1000' : '100';
        const taskbarBtn = document.querySelector(`.window-taskbar-btn[data-window-id="${w.id}"]`);
        if (taskbarBtn) {
            taskbarBtn.classList.toggle('active', w.id === windowId);
        }
    });
}

function minimizeWindow(windowId) {
    const windowState = windows.find(w => w.id === windowId);
    if (!windowState) return;

    windowState.minimized = !windowState.minimized;
    windowState.element.classList.toggle('minimized', windowState.minimized);

    if (windowState.minimized && activeWindowId === windowId) {
        activeWindowId = null;
    } else if (!windowState.minimized) {
        focusWindow(windowId);
    }
}

function toggleMaximize(windowId) {
    const windowState = windows.find(w => w.id === windowId);
    if (!windowState) return;

    windowState.maximized = !windowState.maximized;
    windowState.element.classList.toggle('maximized', windowState.maximized);
    
    // Always show sidebar when maximized, check when restored
    if (windowState.maximized) {
        windowState.element.classList.remove('collapsed-sidebar');
    } else {
        const width = parseInt(windowState.element.style.width) || 800;
        updateSidebarVisibility(windowState.element, width);
    }
}

/**
 * Expand a window to fill the full browser width or height on the given axis,
 * based on which resize-handle edge was double-clicked.
 * Horizontal edges (n/s): expand to full available height.
 * Vertical edges (e/w): expand to full available width.
 * Corner handles (ne/nw/se/sw): expand on both axes (full maximize-like but without the .maximized class).
 */
function expandWindowOnAxis(windowId, direction) {
    const windowState = windows.find(w => w.id === windowId);
    if (!windowState || windowState.maximized) return;

    const maxWidth  = window.innerWidth;
    const taskbar   = document.getElementById('taskbar');
    const taskbarH  = taskbar ? taskbar.offsetHeight : 60;
    const maxHeight = window.innerHeight - taskbarH;

    const rect = windowState.element.getBoundingClientRect();
    const isHoriz = direction === 'e' || direction === 'w';  // expand width
    const isVert  = direction === 'n' || direction === 's';  // expand height
    const isCorner = direction.length === 2;

    if (isHoriz || isCorner) {
        windowState.element.style.left  = '0px';
        windowState.element.style.width = `${maxWidth}px`;
    }
    if (isVert || isCorner) {
        windowState.element.style.top    = '0px';
        windowState.element.style.height = `${maxHeight}px`;
    }

    // Update sidebar visibility
    const newWidth = parseInt(windowState.element.style.width) || rect.width;
    updateSidebarVisibility(windowState.element, newWidth);
}

function closeWindow(windowId) {
    const index = windows.findIndex(w => w.id === windowId);
    if (index === -1) return;

    const windowState = windows[index];
    windowState.element.remove();
    
    const taskbarBtn = document.querySelector(`.window-taskbar-btn[data-window-id="${windowId}"]`);
    if (taskbarBtn) taskbarBtn.remove();

    windows.splice(index, 1);
    
    if (activeWindowId === windowId) {
        activeWindowId = windows.length > 0 ? windows[windows.length - 1].id : null;
        if (activeWindowId) focusWindow(activeWindowId);
    }

    updateTaskbarWidth();
}

function startDrag(e, windowId) {
    const windowState = windows.find(w => w.id === windowId);
    if (!windowState || windowState.maximized) return;

    draggedWindow = windowState;
    const rect = windowState.element.getBoundingClientRect();
    dragOffset.x = e.clientX - rect.left;
    dragOffset.y = e.clientY - rect.top;
    
    focusWindow(windowId);
    e.preventDefault();
}

function startResize(e, windowId, direction) {
    const windowState = windows.find(w => w.id === windowId);
    if (!windowState || windowState.maximized) return;

    resizingWindow = { windowState, direction, startX: e.clientX, startY: e.clientY };
    const rect = windowState.element.getBoundingClientRect();
    resizingWindow.startWidth = rect.width;
    resizingWindow.startHeight = rect.height;
    resizingWindow.startLeft = rect.left;
    resizingWindow.startTop = rect.top;

    e.preventDefault();
    e.stopPropagation();
}

function handleMouseMove(e) {
    if (draggedWindow) {
        const newX = e.clientX - dragOffset.x;
        const newY = e.clientY - dragOffset.y;
        draggedWindow.element.style.left = `${newX}px`;
        draggedWindow.element.style.top = `${newY}px`;
        
        // Check if mouse is near top OR over the snap assist widget itself
        const snapAssistRect = snapAssist ? snapAssist.getBoundingClientRect() : null;
        const isOverWidget = snapAssistRect && 
            e.clientX >= snapAssistRect.left && 
            e.clientX <= snapAssistRect.right && 
            e.clientY >= snapAssistRect.top && 
            e.clientY <= snapAssistRect.bottom;
        
        // Show snap assist when dragging near top of screen OR hovering over the widget
        if (e.clientY < 100 || isOverWidget) {
            showSnapAssist();
        } else {
            hideSnapAssist();
        }
    }

    if (resizingWindow) {
        const { windowState, direction, startX, startY, startWidth, startHeight, startLeft, startTop } = resizingWindow;
        const deltaX = e.clientX - startX;
        const deltaY = e.clientY - startY;

        let newWidth = startWidth;
        let newHeight = startHeight;
        let newLeft = startLeft;
        let newTop = startTop;

        if (direction.includes('e')) newWidth = Math.max(600, startWidth + deltaX);
        if (direction.includes('w')) {
            newWidth = Math.max(600, startWidth - deltaX);
            newLeft = startLeft + (startWidth - newWidth);
        }
        if (direction.includes('s')) newHeight = Math.max(400, startHeight + deltaY);
        if (direction.includes('n')) {
            newHeight = Math.max(400, startHeight - deltaY);
            newTop = startTop + (startHeight - newHeight);
        }

        windowState.element.style.width = `${newWidth}px`;
        windowState.element.style.height = `${newHeight}px`;
        windowState.element.style.left = `${newLeft}px`;
        windowState.element.style.top = `${newTop}px`;
        
        // Update sidebar visibility based on width
        updateSidebarVisibility(windowState.element, newWidth);
    }
}

function updateSidebarVisibility(windowElement, width) {
    const threshold = 750; // Collapse sidebar below this width
    if (width < threshold) {
        windowElement.classList.add('collapsed-sidebar');
    } else {
        windowElement.classList.remove('collapsed-sidebar');
    }
}

function handleMouseUp() {
    if (draggedWindow && snapTarget) {
        applySnap(draggedWindow, snapTarget);
    }
    
    draggedWindow = null;
    resizingWindow = null;
    snapTarget = null;
    
    // Clean up hover states
    if (currentHoverZone) {
        currentHoverZone.classList.remove('drag-over');
        currentHoverZone = null;
    }
    
    hideSnapAssist();
}

// Add window click to focus
document.addEventListener('mousedown', (e) => {
    const windowElement = e.target.closest('.window');
    if (windowElement) {
        const windowId = parseInt(windowElement.getAttribute('data-window-id'));
        if (windowId && activeWindowId !== windowId) {
            focusWindow(windowId);
        }
    }
});

// Snap Assist Functions
function showSnapAssist() {
    if (!snapAssist) return;
    snapAssist.classList.remove('hidden');
    snapAssist.classList.add('visible', 'dragging');
}

function hideSnapAssist() {
    if (!snapAssist) return;
    snapAssist.classList.remove('visible', 'dragging');
    // Use timeout to allow fade out animation
    setTimeout(() => {
        if (!snapAssist.classList.contains('visible')) {
            snapAssist.classList.add('hidden');
        }
    }, 200);
}

function applySnap(windowState, snapType) {
    if (!windowState) return;
    
    const taskbarHeight = 60;
    const maxHeight = window.innerHeight - taskbarHeight;
    const maxWidth = window.innerWidth;
    
    // Remove maximized state if it was set
    windowState.maximized = false;
    windowState.element.classList.remove('maximized');
    
    switch (snapType) {
        case 'left-half':
            windowState.element.style.left = '0px';
            windowState.element.style.top = '0px';
            windowState.element.style.width = `${maxWidth / 2}px`;
            windowState.element.style.height = `${maxHeight}px`;
            break;
            
        case 'right-half':
            windowState.element.style.left = `${maxWidth / 2}px`;
            windowState.element.style.top = '0px';
            windowState.element.style.width = `${maxWidth / 2}px`;
            windowState.element.style.height = `${maxHeight}px`;
            break;
            
        case 'top-left':
            windowState.element.style.left = '0px';
            windowState.element.style.top = '0px';
            windowState.element.style.width = `${maxWidth / 2}px`;
            windowState.element.style.height = `${maxHeight / 2}px`;
            break;
            
        case 'top-right':
            windowState.element.style.left = `${maxWidth / 2}px`;
            windowState.element.style.top = '0px';
            windowState.element.style.width = `${maxWidth / 2}px`;
            windowState.element.style.height = `${maxHeight / 2}px`;
            break;
            
        case 'bottom-left':
            windowState.element.style.left = '0px';
            windowState.element.style.top = `${maxHeight / 2}px`;
            windowState.element.style.width = `${maxWidth / 2}px`;
            windowState.element.style.height = `${maxHeight / 2}px`;
            break;
            
        case 'bottom-right':
            windowState.element.style.left = `${maxWidth / 2}px`;
            windowState.element.style.top = `${maxHeight / 2}px`;
            windowState.element.style.width = `${maxWidth / 2}px`;
            windowState.element.style.height = `${maxHeight / 2}px`;
            break;
            
        case 'maximize':
            windowState.element.style.left = '0px';
            windowState.element.style.top = '0px';
            windowState.element.style.width = `${maxWidth}px`;
            windowState.element.style.height = `${maxHeight}px`;
            break;
    }
    
    // Update sidebar visibility based on new width
    const newWidth = parseInt(windowState.element.style.width);
    updateSidebarVisibility(windowState.element, newWidth);
}

// Context Menu Functions
let contextMenusInitialized = false;

function setupContextMenus() {
    if (contextMenusInitialized) {
        return;
    }

    contextMenu = document.getElementById('context-menu');
    backgroundContextMenu = document.getElementById('background-context-menu');
    
    // Close context menus when clicking anywhere
    document.addEventListener('click', hideContextMenus);
    
    // File/folder context menu item handlers
    contextMenu.querySelectorAll('.context-menu-item').forEach(item => {
        item.addEventListener('click', handleContextMenuAction);
    });
    
    // Background context menu item handlers  
    backgroundContextMenu.querySelectorAll('.context-menu-item').forEach(item => {
        item.addEventListener('click', handleBackgroundContextMenuAction);
    });
    
    contextMenusInitialized = true;
}

function showContextMenu(e, item) {
    e.preventDefault();
    hideContextMenus();
    
    contextMenuTarget = item;
    contextMenu.classList.remove('hidden');
    positionMenu(contextMenu, e.pageX, e.pageY);

    const downloadBtn = contextMenu.querySelector('[data-action="download"]');
    const openBtn     = contextMenu.querySelector('[data-action="open"]');
    const editBtn     = contextMenu.querySelector('[data-action="edit"]');
    const previewBtn  = contextMenu.querySelector('[data-action="preview"]');
    const unzipBtn    = contextMenu.querySelector('[data-action="unzip"]');
    const pinBtn      = contextMenu.querySelector('[data-action="pin-to-sidebar"]');
    const pinLabel    = document.getElementById('ctx-pin-sidebar-label');

    const wallpaperBtn      = contextMenu.querySelector('[data-action="set-wallpaper"]');
    const wallpaperDivider  = document.getElementById('ctx-wallpaper-divider');

    if (item.isDirectory) {
        downloadBtn.classList.add('disabled');
        openBtn.classList.remove('disabled');
        editBtn?.classList.add('disabled');
        previewBtn.classList.add('disabled');
        unzipBtn?.classList.add('disabled');
        pinBtn?.classList.remove('disabled');
        if (pinLabel) pinLabel.textContent = isPinned(item.path) ? 'Unpin from Sidebar' : 'Pin to Sidebar';
        wallpaperBtn?.classList.add('disabled');
        if (wallpaperDivider) wallpaperDivider.style.display = 'none';
    } else {
        downloadBtn.classList.remove('disabled');
        openBtn.classList.add('disabled');
        editBtn?.classList.toggle('disabled', !isEditable(item));
        previewBtn.classList.remove('disabled');
        const isZip = item.name.toLowerCase().endsWith('.zip') || item.type === 'archive';
        unzipBtn?.classList.toggle('disabled', !isZip);
        pinBtn?.classList.add('disabled');
        const canWallpaper = isWallpaperCandidate(item);
        wallpaperBtn?.classList.toggle('disabled', !canWallpaper);
        if (wallpaperDivider) wallpaperDivider.style.display = canWallpaper ? '' : 'none';
    }
}

function showBackgroundContextMenu(e, windowId, currentPath) {
    e.preventDefault();
    hideContextMenus();
    
    contextMenuTarget = { windowId, path: currentPath };
    backgroundContextMenu.classList.remove('hidden');
    positionMenu(backgroundContextMenu, e.pageX, e.pageY);
    
    // Enable/disable paste based on clipboard
    const pasteBtn = backgroundContextMenu.querySelector('[data-action="paste"]');
    if (clipboard.items.length > 0) {
        pasteBtn.classList.remove('disabled');
    } else {
        pasteBtn.classList.add('disabled');
    }
}

function hideContextMenus() {
    if (contextMenu) contextMenu.classList.add('hidden');
    if (backgroundContextMenu) backgroundContextMenu.classList.add('hidden');
    hideSidebarContextMenu();
    contextMenuTarget = null;
}

async function handleContextMenuAction(e) {
    e.stopPropagation();
    const action = e.currentTarget.getAttribute('data-action');
    const target = contextMenuTarget;
    hideContextMenus();
    if (!target) return;

    const windowId = target.windowId;

    try {
        switch (action) {
            case 'open':
                if (target.isDirectory) {
                    const windowElement = document.querySelector(`.window[data-window-id="${windowId}"]`);
                    navigateWindow(parseInt(windowElement.getAttribute('data-window-id')), target.path);
                }
                break;

            case 'preview':
                if (!target.isDirectory) await openPreview(target);
                break;

            case 'edit':
                if (!target.isDirectory && isEditable(target)) await openEditor(target);
                break;

            case 'download':
                if (!target.isDirectory) await downloadFile(target.path);
                break;

            case 'rename': {
                const newName = await showInputModal({ title: 'Rename', label: 'New name:', value: target.name, confirmText: 'Rename' });
                if (newName && newName !== target.name) {
                    await renameItem(target.path, newName);
                    await refreshCurrentWindow();
                }
                break;
            }

            case 'delete': {
                const selItems = getWindowSelectedItems(windowId);
                if (selItems.length > 1) {
                    await handleBulkDelete(selItems, windowId);
                } else {
                    const ok = await showConfirmModal({ title: 'Delete', message: `Delete "${target.name}"? This cannot be undone.`, confirmText: 'Delete', danger: true });
                    if (ok) {
                        await deleteItem(target.path);
                        await refreshCurrentWindow();
                    }
                }
                break;
            }

            case 'copy': {
                const selCopy = getWindowSelectedItems(windowId);
                clipboard = { items: selCopy.length > 1 ? selCopy : [target], operation: 'copy' };
                showToast(`📋 Copied ${clipboard.items.length} item${clipboard.items.length !== 1 ? 's' : ''}`);
                break;
            }

            case 'cut': {
                const selCut = getWindowSelectedItems(windowId);
                clipboard = { items: selCut.length > 1 ? selCut : [target], operation: 'cut' };
                showToast(`✂️ Cut ${clipboard.items.length} item${clipboard.items.length !== 1 ? 's' : ''}`);
                break;
            }

            case 'paste':
                if (clipboard.items.length > 0) {
                    const ws = windows.find(w => w.id === windowId);
                    const destPath = ws ? ws.path : target.path;
                    if (clipboard.items.length > 1) {
                        if (clipboard.operation === 'copy') await bulkCopy(clipboard.items.map(i => i.path), destPath);
                        else await bulkMove(clipboard.items.map(i => i.path), destPath);
                    } else {
                        if (clipboard.operation === 'copy') await copyItem(clipboard.items[0].path, destPath);
                        else await moveItem(clipboard.items[0].path, destPath);
                    }
                    if (clipboard.operation === 'cut') clipboard = { items: [], operation: null };
                    await refreshCurrentWindow();
                }
                break;

            case 'zip-selection': {
                const selZip = getWindowSelectedItems(windowId);
                const ws = windows.find(w => w.id === windowId);
                const itemsToZip = selZip.length > 0 ? selZip : [target];
                await handleZipSelection(itemsToZip, ws?.path || target.path.split('/').slice(0,-1).join('/'), windowId);
                break;
            }

            case 'unzip':
                if (target.type === 'archive' || target.name.toLowerCase().endsWith('.zip')) {
                    await handleExtractZip(target, windowId);
                }
                break;

            case 'permissions':
                await openPermissionsModal(target);
                break;

            case 'properties':
                await showPropertiesModal(target);
                break;

            case 'set-wallpaper':
                if (isWallpaperCandidate(target)) {
                    await setWallpaperFromPath(target.path);
                }
                break;

            case 'pin-to-sidebar':
                if (target.isDirectory) {
                    if (isPinned(target.path)) {
                        await removePin(target.path);
                        showToast(`📌 Unpinned "${target.name}" from sidebar`);
                    } else {
                        await addPin(target.path, target.name, '📁');
                        showToast(`📌 Pinned "${target.name}" to sidebar`);
                    }
                }
                break;
        }
    } catch (error) {
        showAlertModal({ title: 'Error', message: 'Operation failed: ' + error.message });
    }
}

async function handleBackgroundContextMenuAction(e) {
    e.stopPropagation(); // Prevent click from going through to elements behind
    const action = e.currentTarget.getAttribute('data-action');

    // Capture target BEFORE hideContextMenus() nulls it out
    const target = contextMenuTarget;
    hideContextMenus();

    if (!target) return;

    try {
        switch (action) {
            case 'upload':
                handleUpload(target.windowId, target.path);
                break;

            case 'new-folder': {
                const folderName = await showInputModal({ title: 'New Folder', label: 'Folder name:', confirmText: 'Create' });
                if (folderName) {
                    await createFolder(target.path, folderName);
                    const ws = windows.find(w => w.id === target.windowId);
                    if (ws) await loadWindowContent(ws.element, ws.path);
                }
                break;
            }

            case 'paste':
                if (clipboard.items.length > 0) {
                    const destPath = target.path;
                    for (const clipItem of clipboard.items) {
                        if (clipboard.operation === 'copy') {
                            await copyItem(clipItem.path, destPath);
                        } else if (clipboard.operation === 'cut') {
                            await moveItem(clipItem.path, destPath);
                        }
                    }
                    if (clipboard.operation === 'cut') {
                        clipboard = { items: [], operation: null };
                    }
                    const ws = windows.find(w => w.id === target.windowId);
                    if (ws) await loadWindowContent(ws.element, ws.path);
                }
                break;

            case 'refresh': {
                const ws = windows.find(w => w.id === target.windowId);
                if (ws) await loadWindowContent(ws.element, ws.path);
                break;
            }

            case 'zip-all': {
                const ws = windows.find(w => w.id === target.windowId);
                if (!ws) break;
                const data = await fetchDirectoryContents(ws.path);
                if (data.items.length === 0) { await showAlertModal({ title: 'Nothing to Compress', message: 'This folder is empty.' }); break; }
                await handleZipSelection(data.items, ws.path, target.windowId);
                break;
            }
        }
    } catch (error) {
        showAlertModal({ title: 'Error', message: 'Operation failed: ' + error.message });
    }
}

function handleUpload(windowId, currentPath) {
    const input = document.createElement('input');
    input.type = 'file';
    input.multiple = true;
    input.onchange = async (e) => {
        const files = Array.from(e.target.files);
        if (files.length > 0) {
            try {
                await uploadFiles(currentPath, files);
                const windowState = windows.find(w => w.id === windowId);
                if (windowState) {
                    await loadWindowContent(windowState.element, currentPath);
                }
            } catch (error) {
                showAlertModal({ title: 'Upload Failed', message: 'Upload failed: ' + error.message });
            }
        }
    };
    input.click();
}

async function refreshCurrentWindow() {
    if (!activeWindowId) return;
    const windowState = windows.find(w => w.id === activeWindowId);
    if (windowState) {
        await loadWindowContent(windowState.element, windowState.path);
    }
}

// ─── Phase 4: File Preview ────────────────────────────────────────────────────

let currentPreviewPath = null;

function setupPreviewModal() {
    document.getElementById('preview-overlay').addEventListener('click', closePreview);
    document.getElementById('preview-close-btn').addEventListener('click', closePreview);
    document.getElementById('preview-download-btn').addEventListener('click', () => {
        if (currentPreviewPath) downloadFile(currentPreviewPath);
    });
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && !document.getElementById('preview-modal').classList.contains('hidden')) {
            closePreview();
        }
    });
}

async function openPreview(item) {
    currentPreviewPath = item.path;
    const modal = document.getElementById('preview-modal');
    modal.classList.remove('hidden');

    // Set header
    document.getElementById('preview-icon').textContent = fileIcons[item.type] || fileIcons.default;
    document.getElementById('preview-filename').textContent = item.name;
    document.getElementById('preview-meta').textContent = `${item.size}  •  ${item.modified}`;

    // Reset body to loading
    document.getElementById('preview-loading').style.display = 'block';
    document.getElementById('preview-content-text').classList.add('hidden');
    document.getElementById('preview-content-image').classList.add('hidden');
    document.getElementById('preview-content-pdf').classList.add('hidden');
    document.getElementById('preview-content-binary').classList.add('hidden');
    document.getElementById('preview-truncated-notice').classList.add('hidden');

    try {
        const data = await previewFile(item.path);
        document.getElementById('preview-loading').style.display = 'none';

        if (data.streamUrl) {
            if (data.previewType === 'image-stream') {
                const img = document.getElementById('preview-img');
                img.src = data.streamUrl;
                document.getElementById('preview-content-image').classList.remove('hidden');
            } else if (data.previewType === 'pdf-stream') {
                const frame = document.getElementById('preview-pdf-frame');
                frame.src = data.streamUrl;
                document.getElementById('preview-content-pdf').classList.remove('hidden');
            }
            return;
        }

        if (data.type === 'text') {
            const pre = document.getElementById('preview-text-pre');
            const code = document.createElement('code');
            code.textContent = data.text;

            // Map extension → highlight.js language name
            const extLangMap = {
                js: 'javascript', ts: 'typescript', py: 'python', rb: 'ruby',
                java: 'java', c: 'c', cpp: 'cpp', h: 'cpp', cs: 'csharp',
                go: 'go', rs: 'rust', php: 'php', swift: 'swift', kt: 'kotlin',
                sh: 'bash', bash: 'bash', zsh: 'bash', fish: 'bash',
                html: 'html', htm: 'html', xml: 'xml', svg: 'xml',
                css: 'css', scss: 'scss', less: 'less',
                json: 'json', yaml: 'yaml', yml: 'yaml', toml: 'ini', ini: 'ini', cfg: 'ini', conf: 'ini',
                md: 'markdown', sql: 'sql', dockerfile: 'dockerfile',
                lua: 'lua', r: 'r', perl: 'perl', pl: 'perl',
                txt: null, log: null, csv: null,
            };
            const rawExt = data.ext.replace('.', '').toLowerCase();
            const lang = extLangMap.hasOwnProperty(rawExt) ? extLangMap[rawExt] : null;

            pre.innerHTML = '';

            if (lang && typeof hljs !== 'undefined') {
                try {
                    code.className = `language-${lang}`;
                    pre.appendChild(code);
                    hljs.highlightElement(code);
                    // Add a small language badge
                    const badge = document.createElement('div');
                    badge.className = 'hljs-lang-badge';
                    badge.textContent = lang;
                    pre.style.position = 'relative';
                    pre.appendChild(badge);
                } catch {
                    pre.textContent = data.text;
                }
            } else {
                pre.textContent = data.text;
            }

            document.getElementById('preview-content-text').classList.remove('hidden');
            if (data.truncated) document.getElementById('preview-truncated-notice').classList.remove('hidden');
        } else if (data.type === 'image') {
            // SVG as text blob
            const blob = new Blob([data.data], { type: data.mimeType });
            document.getElementById('preview-img').src = URL.createObjectURL(blob);
            document.getElementById('preview-content-image').classList.remove('hidden');
        } else {
            // binary
            document.getElementById('preview-binary-name').textContent = item.name;
            document.getElementById('preview-binary-meta').textContent = `${item.size} • ${item.type} file`;
            document.getElementById('preview-content-binary').classList.remove('hidden');
            document.getElementById('preview-binary-download').onclick = () => downloadFile(item.path);
        }
    } catch (err) {
        document.getElementById('preview-loading').textContent = 'Preview unavailable for this file.';
    }
}

function closePreview() {
    document.getElementById('preview-modal').classList.add('hidden');
    // Clear iframe src to stop PDF loading
    document.getElementById('preview-pdf-frame').src = '';
    document.getElementById('preview-img').src = '';
    currentPreviewPath = null;
}

// ─── Text Editor ─────────────────────────────────────────────────────────────

// Extensions that open in the editor instead of the preview panel
const EDITABLE_EXTS = new Set([
    '.txt', '.md', '.markdown', '.rst',
    '.js', '.mjs', '.cjs', '.ts', '.jsx', '.tsx',
    '.json', '.jsonc', '.json5',
    '.css', '.scss', '.less',
    '.html', '.htm', '.xml', '.svg',
    '.sh', '.bash', '.zsh', '.fish',
    '.py', '.rb', '.pl', '.php', '.lua', '.r',
    '.java', '.c', '.cpp', '.h', '.hpp', '.cs', '.go', '.rs', '.swift', '.kt',
    '.yaml', '.yml', '.toml', '.ini', '.cfg', '.conf', '.env',
    '.sql', '.graphql', '.gql',
    '.dockerfile', '.gitignore', '.gitattributes', '.editorconfig',
    '.csv', '.log',
]);

// "Prose" extensions get the rich-text formatting toolbar
const PROSE_EXTS = new Set(['.txt', '.md', '.markdown', '.rst', '.csv', '.log']);

// ext → hljs language name (null = plain text, no highlight)
const EXT_LANG_MAP = {
    js:'javascript', mjs:'javascript', cjs:'javascript',
    ts:'typescript', jsx:'javascript', tsx:'typescript',
    py:'python', rb:'ruby', pl:'perl', php:'php', lua:'lua', r:'r',
    java:'java', c:'c', cpp:'cpp', h:'cpp', hpp:'cpp',
    cs:'csharp', go:'go', rs:'rust', swift:'swift', kt:'kotlin',
    sh:'bash', bash:'bash', zsh:'bash', fish:'bash',
    html:'html', htm:'html', xml:'xml', svg:'xml',
    css:'css', scss:'scss', less:'less',
    json:'json', jsonc:'json', json5:'json',
    yaml:'yaml', yml:'yaml', toml:'ini', ini:'ini', cfg:'ini', conf:'ini', env:'ini',
    sql:'sql', graphql:'graphql', gql:'graphql',
    md:'markdown', markdown:'markdown', rst:'markdown',
    dockerfile:'dockerfile',
    txt:null, log:null, csv:null,
};

function isEditable(item) {
    if (item.isDirectory) return false;
    const name = item.name.toLowerCase();
    const noExtNames = new Set(['dockerfile','makefile','gemfile','rakefile','.gitignore','.gitattributes','.editorconfig','.env','.env.local','.env.example']);
    if (noExtNames.has(name)) return true;
    const ext = name.includes('.') ? '.' + name.split('.').pop() : '';
    return EDITABLE_EXTS.has(ext);
}

// ── Editor state ──────────────────────────────────────────────────────────────
let editorFilePath    = null;
let editorDirty       = false;
let editorIsRich      = false;
let editorWrapOn      = true;
let editorLnumsOn     = false;
let editorFindOpen    = false;
let editorFindMatches = [];
let editorFindIdx     = -1;
let editorHljsLang    = null;
let editorHighlightTimer = null;

// ── Drag/resize state ─────────────────────────────────────────────────────────
let editorDragging   = false;
let editorResizing   = null;
let editorDragOffset = { x: 0, y: 0 };
let editorMaximized  = false;
let editorPrevGeom   = null;

// ── Caret helpers for contenteditable ────────────────────────────────────────
// Returns a plain-text character offset within `root`
function getCaretOffset(root) {
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0) return 0;
    const range = sel.getRangeAt(0).cloneRange();
    range.selectNodeContents(root);
    range.setEnd(sel.getRangeAt(0).endContainer, sel.getRangeAt(0).endOffset);
    return range.toString().length;
}

// Restores caret to plain-text offset `offset` within `root`
function setCaretOffset(root, offset) {
    const sel = window.getSelection();
    if (!sel) return;
    let remaining = offset;
    let found = false;

    function walkNodes(node) {
        if (found) return;
        if (node.nodeType === Node.TEXT_NODE) {
            if (remaining <= node.length) {
                const range = document.createRange();
                range.setStart(node, remaining);
                range.collapse(true);
                sel.removeAllRanges();
                sel.addRange(range);
                found = true;
            } else {
                remaining -= node.length;
            }
        } else {
            for (const child of node.childNodes) {
                walkNodes(child);
                if (found) return;
            }
        }
    }
    walkNodes(root);

    // If offset was past the end, place caret at end
    if (!found) {
        const range = document.createRange();
        range.selectNodeContents(root);
        range.collapse(false);
        sel.removeAllRanges();
        sel.addRange(range);
    }
}

// Extract plain text from the contenteditable code element
function editorGetPlainText() {
    const code = document.getElementById('editor-code');
    if (!code) return '';
    // innerText handles <br> → \n correctly for contenteditable
    return code.innerText;
}

// ── Syntax highlight (contenteditable approach) ───────────────────────────────
function scheduleHighlight() {
    clearTimeout(editorHighlightTimer);
    editorHighlightTimer = setTimeout(runHighlight, 120);
}

function runHighlight() {
    if (editorIsRich || !editorHljsLang) return;
    const code = document.getElementById('editor-code');
    if (!code || typeof hljs === 'undefined') return;

    // Save caret position as plain-text offset
    const offset = getCaretOffset(code);

    // Get the current raw text
    const rawText = code.innerText;

    try {
        const result = hljs.highlight(rawText, { language: editorHljsLang, ignoreIllegals: true });
        code.innerHTML = result.value;
    } catch {
        code.textContent = rawText;
    }

    // Restore caret
    setCaretOffset(code, offset);

    // Sync line numbers
    syncLineNumbers();
}

function applyWrap() {
    const pre = document.getElementById('editor-highlight-pre');
    if (pre) pre.classList.toggle('wrap-on', editorWrapOn);
}

// ── Init ─────────────────────────────────────────────────────────────────────
function initEditor() {
    const panel      = document.getElementById('editor-panel');
    const header     = document.getElementById('editor-header');
    const closeBtn   = document.getElementById('editor-close-btn');
    const saveBtn    = document.getElementById('editor-save-btn');
    const code       = document.getElementById('editor-code');
    const richtext   = document.getElementById('editor-richtext');
    const wrapBtn    = document.getElementById('editor-wrap-btn');
    const lnumsBtn   = document.getElementById('editor-lnums-btn');
    const fsSelect   = document.getElementById('editor-fontsize-select');
    const findInput  = document.getElementById('editor-find-input');
    const findPrev   = document.getElementById('editor-find-prev-btn');
    const findNext   = document.getElementById('editor-find-next-btn');
    const findToggle = document.getElementById('editor-find-toggle-btn');
    const lineNums   = document.getElementById('editor-line-numbers');

    // ── Drag ──────────────────────────────────────────────────────
    header.addEventListener('mousedown', (e) => {
        if (e.target.closest('.editor-action-btn')) return;
        editorDragging = true;
        const rect = panel.getBoundingClientRect();
        editorDragOffset.x = e.clientX - rect.left;
        editorDragOffset.y = e.clientY - rect.top;
        // Register editor panel as the active dragged window so snap assist works
        draggedWindow = { element: panel, maximized: editorMaximized };
        editorFocusPanel();
        e.preventDefault();
    });

    // ── Resize handles ────────────────────────────────────────────
    panel.querySelectorAll('.editor-resize-handle').forEach(handle => {
        handle.addEventListener('mousedown', (e) => {
            const dir = [...handle.classList]
                .find(c => c.startsWith('er-') && c !== 'editor-resize-handle')
                .replace('er-', '');
            const rect = panel.getBoundingClientRect();
            editorResizing = {
                dir,
                startX: e.clientX, startY: e.clientY,
                startW: rect.width,  startH: rect.height,
                startL: rect.left,   startT: rect.top,
            };
            e.preventDefault();
            e.stopPropagation();
        });
    });

    // ── Double-click header: maximize/restore ─────────────────────
    header.addEventListener('dblclick', (e) => {
        if (e.target.closest('.editor-action-btn')) return;
        editorToggleMaximize();
    });

    document.addEventListener('mousemove', editorHandleMouseMove);
    document.addEventListener('mouseup',   editorHandleMouseUp);

    // Clicking anywhere on the editor panel brings it to front
    panel.addEventListener('mousedown', () => editorFocusPanel());

    // Close / save
    closeBtn.addEventListener('click', () => maybeCloseEditor());
    saveBtn.addEventListener('click',  () => saveEditor());

    // Wrap
    wrapBtn.addEventListener('click', () => {
        editorWrapOn = !editorWrapOn;
        applyWrap();
        wrapBtn.classList.toggle('active', editorWrapOn);
        syncLineNumbers();
    });

    // Line numbers
    lnumsBtn.addEventListener('click', () => {
        editorLnumsOn = !editorLnumsOn;
        lineNums.classList.toggle('hidden', !editorLnumsOn);
        lnumsBtn.classList.toggle('active', editorLnumsOn);
        syncLineNumbers();
    });

    // Font size
    fsSelect.addEventListener('change', () => {
        const sz = fsSelect.value + 'px';
        const pre = document.getElementById('editor-highlight-pre');
        if (pre) pre.style.fontSize = sz;
        richtext.style.fontSize = sz;
        lineNums.style.fontSize = sz;
        syncLineNumbers();
    });

    // Find
    findToggle.addEventListener('click', () => toggleFind());
    findInput.addEventListener('input', () => runFind());
    findPrev.addEventListener('click',  () => stepFind(-1));
    findNext.addEventListener('click',  () => stepFind(1));

    // Code element: input → dirty + schedule highlight + stats
    code.addEventListener('input', () => {
        setDirty(true);
        if (editorHljsLang) {
            scheduleHighlight();
        } else {
            syncLineNumbers();
        }
        updateFooterStats();
    });

    // Sync line-numbers scroll with code-wrap scroll
    const codeWrap = document.getElementById('editor-code-wrap');
    codeWrap.addEventListener('scroll', () => {
        lineNums.scrollTop = codeWrap.scrollTop;
    });

    // Rich text dirty
    richtext.addEventListener('input', () => setDirty(true));

    // Format toolbar
    document.querySelectorAll('.editor-tb-btn[data-cmd]').forEach(btn => {
        btn.addEventListener('mousedown', (e) => {
            e.preventDefault();
            document.execCommand(btn.getAttribute('data-cmd'), false, null);
            richtext.focus();
        });
    });

    // Tab key in code editor → insert 4 spaces (preserves browser undo)
    code.addEventListener('keydown', (e) => {
        if (e.key === 'Tab') {
            e.preventDefault();
            document.execCommand('insertText', false, '    ');
        }
    });

    // Global keyboard shortcuts
    document.addEventListener('keydown', (e) => {
        const panel = document.getElementById('editor-panel');
        if (!panel || panel.classList.contains('hidden')) return;
        if (e.ctrlKey || e.metaKey) {
            if (e.key === 's') { e.preventDefault(); saveEditor(); return; }
            if (e.key === 'f') { e.preventDefault(); toggleFind(true); return; }
        }
        if (e.key === 'Escape') {
            if (editorFindOpen) { toggleFind(false); return; }
            maybeCloseEditor();
        }
        if (e.key === 'Enter' && editorFindOpen && document.activeElement === findInput) {
            e.preventDefault(); stepFind(e.shiftKey ? -1 : 1);
        }
    });
}

// ── Editor focus / minimize / taskbar ────────────────────────────────────────
let editorMinimized = false;

function editorFocusPanel() {
    const panel = document.getElementById('editor-panel');
    if (!panel) return;
    // Raise editor, lower all regular windows
    panel.classList.add('editor-focused');
    windows.forEach(w => { w.element.style.zIndex = '100'; });
    // Deactivate all regular taskbar buttons
    document.querySelectorAll('.window-taskbar-btn').forEach(b => b.classList.remove('active'));
    // Mark editor taskbar button active
    const btn = document.getElementById('editor-taskbar-btn');
    if (btn) btn.classList.add('active');
    activeWindowId = null;
}

function editorBlurPanel() {
    const panel = document.getElementById('editor-panel');
    if (panel) panel.classList.remove('editor-focused');
    const btn = document.getElementById('editor-taskbar-btn');
    if (btn) btn.classList.remove('active');
}

function editorToggleMinimize() {
    const panel = document.getElementById('editor-panel');
    if (!panel) return;
    editorMinimized = !editorMinimized;
    panel.classList.toggle('editor-minimized', editorMinimized);
    if (!editorMinimized) editorFocusPanel();
    else editorBlurPanel();
}

function createEditorTaskbarButton(filename) {
    // Remove any existing one first
    removeEditorTaskbarButton();
    const btn = document.createElement('button');
    btn.id = 'editor-taskbar-btn';
    btn.className = 'window-taskbar-btn active';
    btn.textContent = '📄 ' + filename;
    btn.addEventListener('click', () => {
        const panel = document.getElementById('editor-panel');
        if (!panel) return;
        if (editorMinimized) {
            editorToggleMinimize();        // restore
        } else if (panel.classList.contains('editor-focused')) {
            editorToggleMinimize();        // minimize when clicking active button
        } else {
            editorFocusPanel();            // bring to front
        }
    });
    document.getElementById('window-buttons').appendChild(btn);
}

function removeEditorTaskbarButton() {
    const btn = document.getElementById('editor-taskbar-btn');
    if (btn) btn.remove();
}


function editorHandleMouseMove(e) {
    const panel = document.getElementById('editor-panel');
    if (!panel) return;
    if (editorDragging) {
        panel.style.left = `${Math.max(0, e.clientX - editorDragOffset.x)}px`;
        panel.style.top  = `${Math.max(0, e.clientY - editorDragOffset.y)}px`;

        // Show/hide snap assist widget (same logic as regular windows)
        const snapAssistRect = snapAssist ? snapAssist.getBoundingClientRect() : null;
        const isOverWidget   = snapAssistRect &&
            e.clientX >= snapAssistRect.left && e.clientX <= snapAssistRect.right &&
            e.clientY >= snapAssistRect.top  && e.clientY <= snapAssistRect.bottom;
        if (e.clientY < 100 || isOverWidget) showSnapAssist();
        else hideSnapAssist();
        return;
    }
    if (editorResizing) {
        const { dir, startX, startY, startW, startH, startL, startT } = editorResizing;
        const dx = e.clientX - startX, dy = e.clientY - startY;
        const minW = 480, minH = 320;
        let w = startW, h = startH, l = startL, t = startT;
        if (dir.includes('e')) w = Math.max(minW, startW + dx);
        if (dir.includes('s')) h = Math.max(minH, startH + dy);
        if (dir.includes('w')) { w = Math.max(minW, startW - dx); l = startL + (startW - w); }
        if (dir.includes('n')) { h = Math.max(minH, startH - dy); t = startT + (startH - h); }
        panel.style.width  = `${w}px`;
        panel.style.height = `${h}px`;
        panel.style.left   = `${l}px`;
        panel.style.top    = `${t}px`;
    }
}

function editorHandleMouseUp() {
    if (editorDragging && snapTarget) {
        // Apply the snap layout to the editor panel
        const panel = document.getElementById('editor-panel');
        applySnap({ element: panel, maximized: editorMaximized }, snapTarget);
        // Sync our maximized state if the snap covered the full screen
        editorMaximized = (snapTarget === 'maximize');
    }
    editorDragging = false;
    editorResizing = null;
    // Clear draggedWindow so snap zones stop responding
    draggedWindow = null;
    snapTarget    = null;
    hideSnapAssist();
}

function editorToggleMaximize() {
    const panel   = document.getElementById('editor-panel');
    const taskbar = document.getElementById('taskbar');
    const tbH     = taskbar ? taskbar.offsetHeight : 60;
    if (!editorMaximized) {
        editorPrevGeom = { left: panel.style.left, top: panel.style.top, width: panel.style.width, height: panel.style.height };
        panel.style.left         = '0px';
        panel.style.top          = '0px';
        panel.style.width        = `${window.innerWidth}px`;
        panel.style.height       = `${window.innerHeight - tbH}px`;
        panel.style.borderRadius = '0';
    } else {
        Object.assign(panel.style, editorPrevGeom);
        panel.style.borderRadius = '';
    }
    editorMaximized = !editorMaximized;
}

// ── Open/close ────────────────────────────────────────────────────────────────
async function openEditor(item) {
    editorFilePath  = item.path;
    editorDirty     = false;
    editorMaximized = false;

    const rawExt = item.name.includes('.') ? item.name.split('.').pop().toLowerCase() : '';
    const ext    = '.' + rawExt;
    editorIsRich   = PROSE_EXTS.has(ext);
    editorHljsLang = EXT_LANG_MAP.hasOwnProperty(rawExt) ? EXT_LANG_MAP[rawExt] : null;

    // panel element is #editor-panel directly (no modal wrapper)
    const panel    = document.getElementById('editor-panel');
    const code     = document.getElementById('editor-code');
    const pre      = document.getElementById('editor-highlight-pre');
    const richtext = document.getElementById('editor-richtext');
    const codeWrap = document.getElementById('editor-code-wrap');
    const fmtGrp   = document.getElementById('editor-format-group');
    const lineNums = document.getElementById('editor-line-numbers');

    document.getElementById('editor-filename').textContent  = item.name;
    document.getElementById('editor-icon').textContent      = editorIsRich ? '📝' : '📄';
    document.getElementById('editor-dirty-dot').classList.add('hidden');
    document.getElementById('editor-stats').textContent     = '';

    // Mode
    fmtGrp.style.display = editorIsRich ? '' : 'none';
    codeWrap.classList.toggle('hidden', editorIsRich);
    richtext.classList.toggle('hidden', !editorIsRich);

    // Plain-text (no hljs) styling
    code.classList.toggle('plain-text', !editorHljsLang && !editorIsRich);

    // Find reset
    editorFindOpen = false;
    document.getElementById('editor-find-group').classList.add('find-hidden');
    document.getElementById('editor-find-input').value = '';
    document.getElementById('editor-find-status').textContent = '';

    // Defaults
    editorWrapOn  = true;
    editorLnumsOn = !editorIsRich;
    applyWrap();
    document.getElementById('editor-wrap-btn').classList.toggle('active', editorWrapOn);
    lineNums.classList.toggle('hidden', !editorLnumsOn);
    document.getElementById('editor-lnums-btn').classList.toggle('active', editorLnumsOn);

    // Position panel centred on first open
    panel.style.borderRadius = '';
    const vw = window.innerWidth, vh = window.innerHeight;
    const pw = Math.min(Math.max(900, vw * 0.82), vw - 40);
    const ph = Math.min(Math.max(560, vh * 0.84), vh - 80);
    panel.style.width  = `${pw}px`;
    panel.style.height = `${ph}px`;
    panel.style.left   = `${Math.round((vw - pw) / 2)}px`;
    panel.style.top    = `${Math.round((vh - ph) / 2 - 30)}px`;

    panel.classList.remove('hidden');
    editorMinimized = false;
    createEditorTaskbarButton(item.name);
    editorFocusPanel();

    // Load content
    try {
        const res  = await fetch(`${API_BASE}/api/preview?path=${encodeURIComponent(item.path)}`);
        if (!res.ok) throw new Error('Failed to load');
        const data = await res.json();

        if (data.type === 'text') {
            if (editorIsRich) {
                richtext.innerText = data.text;
                richtext.focus();
            } else if (editorHljsLang) {
                // Set plain text first (safe), then highlight
                code.textContent = data.text;
                runHighlight();
                code.focus();
                // Place caret at start
                setCaretOffset(code, 0);
            } else {
                // Plain text — no highlighting, just show as-is
                code.textContent = data.text;
                code.focus();
                setCaretOffset(code, 0);
            }
            syncLineNumbers();
            updateFooterStats();
        } else {
            closeEditor();
            showAlertModal({ title: 'Cannot Edit', message: 'This file is not a text file and cannot be edited.' });
        }
    } catch (err) {
        closeEditor();
        showAlertModal({ title: 'Error', message: 'Could not load file: ' + err.message });
    }
}

function setDirty(dirty) {
    editorDirty = dirty;
    document.getElementById('editor-dirty-dot').classList.toggle('hidden', !dirty);
    document.getElementById('editor-save-btn').style.fontWeight = dirty ? '700' : '';
}

async function saveEditor() {
    if (!editorFilePath) return;
    const richtext = document.getElementById('editor-richtext');
    const content  = editorIsRich ? richtext.innerText : editorGetPlainText();
    const btn = document.getElementById('editor-save-btn');
    btn.disabled = true; btn.textContent = '💾 Saving…';
    try {
        const res = await fetch(`${API_BASE}/api/write`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ path: editorFilePath, content }),
        });
        if (!res.ok) { const err = await res.json(); throw new Error(err.error || 'Save failed'); }
        setDirty(false);
        showToast('💾 Saved successfully');
    } catch (err) {
        showAlertModal({ title: 'Save Failed', message: err.message });
    } finally {
        btn.disabled = false; btn.textContent = '💾 Save';
    }
}

async function maybeCloseEditor() {
    if (editorDirty) {
        const ok = await showConfirmModal({ title: 'Unsaved Changes', message: 'You have unsaved changes. Close without saving?', confirmText: 'Close Without Saving', danger: true });
        if (!ok) return;
    }
    closeEditor();
}

function closeEditor() {
    document.getElementById('editor-panel').classList.add('hidden');
    const code = document.getElementById('editor-code');
    if (code) { code.textContent = ''; code.innerHTML = ''; }
    document.getElementById('editor-richtext').innerHTML = '';
    editorFilePath = null; editorDirty = false;
    editorFindMatches = []; editorFindIdx = -1;
    editorMaximized = false; editorPrevGeom = null;
    editorMinimized = false;
    clearTimeout(editorHighlightTimer);
    removeEditorTaskbarButton();
    // Restore focus to the most recent regular window
    if (windows.length > 0) {
        const lastWin = windows[windows.length - 1];
        focusWindow(lastWin.id);
    }
}

function syncLineNumbers() {
    const lineNums = document.getElementById('editor-line-numbers');
    if (!lineNums || lineNums.classList.contains('hidden')) return;
    const text  = editorIsRich ? '' : editorGetPlainText();
    const count = (text.match(/\n/g) || []).length + 1;
    lineNums.textContent = Array.from({ length: count }, (_, i) => i + 1).join('\n');
}

function updateFooterStats() {
    const val   = editorIsRich ? document.getElementById('editor-richtext').innerText : editorGetPlainText();
    const lines = (val.match(/\n/g) || []).length + 1;
    const words = val.trim() ? val.trim().split(/\s+/).length : 0;
    document.getElementById('editor-stats').textContent = `Lines: ${lines}  Words: ${words}  Chars: ${val.length}`;
}

function toggleFind(forceOpen) {
    const group = document.getElementById('editor-find-group');
    const input = document.getElementById('editor-find-input');
    editorFindOpen = (forceOpen !== undefined) ? forceOpen : !editorFindOpen;
    group.classList.toggle('find-hidden', !editorFindOpen);
    if (editorFindOpen) { input.focus(); input.select(); if (input.value) runFind(); }
    else { clearFindHighlights(); document.getElementById('editor-find-status').textContent = ''; document.getElementById('editor-code')?.focus(); }
}

function runFind() {
    const input  = document.getElementById('editor-find-input');
    const status = document.getElementById('editor-find-status');
    const query  = input.value;
    editorFindMatches = []; editorFindIdx = -1;
    if (!query) { input.classList.remove('find-no-match'); status.textContent = ''; return; }
    const text   = editorGetPlainText();
    const lower  = text.toLowerCase(), lowerQ = query.toLowerCase();
    let idx = 0;
    while ((idx = lower.indexOf(lowerQ, idx)) !== -1) { editorFindMatches.push(idx); idx += lowerQ.length; }
    if (!editorFindMatches.length) { input.classList.add('find-no-match'); status.textContent = 'No matches'; }
    else { input.classList.remove('find-no-match'); editorFindIdx = 0; scrollToFindMatch(editorFindMatches[0], query.length); status.textContent = `1 / ${editorFindMatches.length}`; }
}

function stepFind(dir) {
    if (!editorFindMatches.length) return;
    editorFindIdx = (editorFindIdx + dir + editorFindMatches.length) % editorFindMatches.length;
    scrollToFindMatch(editorFindMatches[editorFindIdx], document.getElementById('editor-find-input').value.length);
    document.getElementById('editor-find-status').textContent = `${editorFindIdx + 1} / ${editorFindMatches.length}`;
}

function scrollToFindMatch(start, len) {
    const code = document.getElementById('editor-code');
    if (!code) return;
    // Use Range to select the match — caret-based navigation via setCaretOffset
    setCaretOffset(code, start);
    // Also extend selection to cover the match
    try {
        const sel = window.getSelection();
        if (sel && sel.rangeCount > 0) {
            const range = sel.getRangeAt(0).cloneRange();
            // Walk forward `len` chars
            let remaining = len;
            function extendRange(node) {
                if (remaining <= 0) return;
                if (node.nodeType === Node.TEXT_NODE) {
                    const take = Math.min(remaining, node.length - range.endOffset);
                    if (take > 0) { range.setEnd(node, range.endOffset + take); remaining -= take; }
                } else { for (const c of node.childNodes) extendRange(c); }
            }
            extendRange(range.endContainer);
            sel.removeAllRanges(); sel.addRange(range);
        }
    } catch { /* ignore */ }
    // Scroll code-wrap so selection is visible
    const codeWrap = document.getElementById('editor-code-wrap');
    const linesBefore = editorGetPlainText().substring(0, start).split('\n').length - 1;
    const lh = parseFloat(getComputedStyle(code).lineHeight) || 20.8;
    codeWrap.scrollTop = Math.max(0, linesBefore * lh - codeWrap.clientHeight / 2);
}

function clearFindHighlights() { editorFindMatches = []; editorFindIdx = -1; }

// ─── Phase 4: Toast Notification ────────────────────────────────────────────

let toastTimer = null;
function showToast(message, duration = 3000) {
    const toast = document.getElementById('bulk-toast');
    toast.textContent = message;
    toast.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.add('hidden'), duration);
}

// ─── Phase 4: Bulk Operations ────────────────────────────────────────────────

function getWindowSelectedItems(windowId) {
    const ws = windows.find(w => w.id === windowId);
    if (!ws) return [];
    return [...ws.element.querySelectorAll('.file-item.selected, .file-card-large.selected, .file-card-small.selected')]
        .map(el => el._itemData).filter(Boolean);
}

async function handleBulkDelete(items, windowId) {
    if (!items.length) return;
    const names = items.length === 1 ? `"${items[0].name}"` : `${items.length} items`;
    const ok = await showConfirmModal({
        title: 'Delete', danger: true, confirmText: 'Delete',
        message: `Delete ${names}? This cannot be undone.`
    });
    if (!ok) return;

    const result = await bulkDelete(items.map(i => i.path));
    showToast(`Deleted ${result.deleted} item${result.deleted !== 1 ? 's' : ''}${result.failed ? `, ${result.failed} failed` : ''}`);
    const ws = windows.find(w => w.id === windowId);
    if (ws) await loadWindowContent(ws.element, ws.path);
}

async function handleZipSelection(items, currentPath, windowId) {
    if (!items.length) return;
    // Strip extension from default name for cleanliness
    const rawDefault = items.length === 1 ? items[0].name.replace(/\.[^.]+$/, '') : 'archive';
    const archiveName = await showInputModal({
        title: 'Compress to ZIP',
        label: 'Archive name:',
        value: rawDefault,
        suffix: '.zip',
        hint: 'The .zip extension will be added automatically.',
        confirmText: 'Create ZIP'
    });
    if (!archiveName) return;
    try {
        showToast('Creating archive…', 30000);
        const result = await createZip(items.map(i => i.path), currentPath, archiveName);
        if (result.success) {
            showToast(`✅ Created: ${result.message}`);
            const ws = windows.find(w => w.id === windowId);
            if (ws) await loadWindowContent(ws.element, ws.path);
        } else {
            await showAlertModal({ title: 'Archive Failed', message: result.error || result.details || 'Unknown error' });
        }
    } catch (err) {
        await showAlertModal({ title: 'Archive Failed', message: 'Failed to create archive: ' + err.message });
    }
}

async function handleExtractZip(item, windowId) {
    try {
        showToast('Extracting…', 30000);
        const result = await extractZip(item.path);
        if (result.success) {
            showToast(`✅ ${result.message}`);
            const ws = windows.find(w => w.id === windowId);
            if (ws) await loadWindowContent(ws.element, ws.path);
        } else {
            showToast(`❌ ${result.error}`);
        }
    } catch (err) {
        showToast('❌ Extraction failed');
    }
}

// ─── Phase 4: Permissions Modal ──────────────────────────────────────────────

let permissionsTargetPath = null;

function setupPermissionsModal() {
    const modal = document.getElementById('permissions-modal');

    modal.querySelector('.modal-close-btn').addEventListener('click', () => modal.classList.add('hidden'));
    modal.querySelector('.modal-btn-cancel').addEventListener('click', () => modal.classList.add('hidden'));
    modal.querySelector('.modal-overlay').addEventListener('click', () => modal.classList.add('hidden'));

    // Checkboxes → update octal
    modal.querySelectorAll('.perm-cb').forEach(cb => {
        cb.addEventListener('change', syncOctalFromCheckboxes);
    });

    // Octal input → update checkboxes
    document.getElementById('perm-octal-input').addEventListener('input', syncCheckboxesFromOctal);

    document.getElementById('perm-apply-btn').addEventListener('click', async () => {
        const octal = document.getElementById('perm-octal-input').value.trim();
        if (!/^[0-7]{3}$/.test(octal)) {
            await showAlertModal({ title: 'Invalid Value', message: 'Please enter a valid 3-digit octal value (e.g. 755).' });
            return;
        }
        try {
            const result = await setPermissions(permissionsTargetPath, octal);
            if (result.success) {
                showToast(`✅ Permissions set to ${octal}`);
                modal.classList.add('hidden');
            } else {
                await showAlertModal({ title: 'Error', message: 'Failed: ' + result.error });
            }
        } catch (err) {
            await showAlertModal({ title: 'Error', message: 'Failed to set permissions: ' + err.message });
        }
    });
}

function syncOctalFromCheckboxes() {
    const modal = document.getElementById('permissions-modal');
    const get = (who, bit) => modal.querySelector(`.perm-cb[data-who="${who}"][data-bit="${bit}"]`)?.checked ? 1 : 0;
    const ownerBits = (get('owner','read') << 2) | (get('owner','write') << 1) | get('owner','execute');
    const groupBits = (get('group','read') << 2) | (get('group','write') << 1) | get('group','execute');
    const otherBits = (get('other','read') << 2) | (get('other','write') << 1) | get('other','execute');
    const octal = `${ownerBits}${groupBits}${otherBits}`;
    document.getElementById('perm-octal-input').value = octal;
    updateSymbolic(ownerBits, groupBits, otherBits);
}

function syncCheckboxesFromOctal() {
    const val = document.getElementById('perm-octal-input').value.trim();
    if (!/^[0-7]{3}$/.test(val)) return;
    const [o, g, t] = val.split('').map(Number);
    setPermCheckboxes('owner', o);
    setPermCheckboxes('group', g);
    setPermCheckboxes('other', t);
    updateSymbolic(o, g, t);
}

function setPermCheckboxes(who, bits) {
    const modal = document.getElementById('permissions-modal');
    modal.querySelector(`.perm-cb[data-who="${who}"][data-bit="read"]`).checked    = !!(bits & 4);
    modal.querySelector(`.perm-cb[data-who="${who}"][data-bit="write"]`).checked   = !!(bits & 2);
    modal.querySelector(`.perm-cb[data-who="${who}"][data-bit="execute"]`).checked = !!(bits & 1);
}

function updateSymbolic(o, g, t) {
    const b = (bits) => [bits&4?'r':'-', bits&2?'w':'-', bits&1?'x':'-'].join('');
    document.getElementById('perm-symbolic').textContent = b(o) + b(g) + b(t);
}

async function openPermissionsModal(item) {
    permissionsTargetPath = item.path;
    document.getElementById('perm-filename').textContent = item.name;
    document.getElementById('permissions-modal').classList.remove('hidden');

    try {
        const data = await getPermissions(item.path);
        document.getElementById('perm-octal-input').value = data.octal;
        setPermCheckboxes('owner', parseInt(data.octal[0]));
        setPermCheckboxes('group', parseInt(data.octal[1]));
        setPermCheckboxes('other', parseInt(data.octal[2]));
        document.getElementById('perm-symbolic').textContent = data.symbolic;
    } catch (err) {
        await showAlertModal({ title: 'Error', message: 'Could not load permissions: ' + err.message });
        document.getElementById('permissions-modal').classList.add('hidden');
    }
}

// ─── Properties Modal ─────────────────────────────────────────────────────────

function formatBytes(bytes) {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

function formatOwner(id, name) {
    if (name) return `${id} (${name})`;
    return `${id}`;
}

async function showPropertiesModal(item) {
    const modal   = document.getElementById('properties-modal');
    const overlay = document.getElementById('properties-modal-overlay');
    const closeX  = document.getElementById('properties-modal-close');
    const closeBtn = document.getElementById('properties-modal-close-btn');
    const content = document.getElementById('properties-content');
    const titleEl = document.getElementById('properties-modal-title');

    titleEl.textContent = `Properties — ${item.name}`;
    content.innerHTML = '<div style="text-align:center;padding:20px;color:var(--text-secondary);">Loading…</div>';
    modal.classList.remove('hidden');

    const close = () => modal.classList.add('hidden');
    overlay.onclick = close;
    closeX.onclick  = close;
    closeBtn.onclick = close;

    try {
        const res = await fetch(`${API_BASE}/api/properties?path=${encodeURIComponent(item.path)}`);
        if (!res.ok) throw new Error(await res.text());
        const d = await res.json();

        const row = (label, value) => `
            <div style="display:flex;gap:12px;padding:4px 0;border-bottom:1px solid var(--border);">
                <div style="min-width:110px;color:var(--text-secondary);font-weight:500;">${label}</div>
                <div style="color:var(--text-primary);word-break:break-all;">${value}</div>
            </div>`;

        const icon = d.isDirectory ? '📁' : '📄';
        const typeLabel = d.isDirectory ? 'Folder' : 'File';
        const sizeStr = `${formatBytes(d.size)} (${d.size.toLocaleString()} bytes)`;
        const ownerStr = formatOwner(d.uid, d.userName);
        const groupStr = formatOwner(d.gid, d.groupName);

        const fmtDate = (iso) => {
            if (!iso) return '—';
            const dt = new Date(iso);
            return dt.toLocaleString();
        };

        content.innerHTML = `
            <div style="display:flex;align-items:center;gap:12px;margin-bottom:16px;">
                <span style="font-size:36px;">${icon}</span>
                <div>
                    <div style="font-weight:600;font-size:15px;">${escapeHtml(d.name)}</div>
                    <div style="color:var(--text-secondary);font-size:12px;">${d.path}</div>
                </div>
            </div>
            <div style="display:flex;flex-direction:column;gap:0;">
                ${row('Type', typeLabel)}
                ${row('Size', sizeStr)}
                ${row('Owner', ownerStr)}
                ${row('Group', groupStr)}
                ${row('Permissions', d.octal)}
                ${row('Modified', fmtDate(d.modified))}
                ${row('Created', fmtDate(d.created))}
                ${row('Accessed', fmtDate(d.accessed))}
            </div>`;
    } catch (err) {
        content.innerHTML = `<div style="color:var(--danger,#e53935);padding:12px;">Failed to load properties: ${escapeHtml(err.message)}</div>`;
    }
}
//
// All persistent state (theme, pins, desktop shortcuts) is stored server-side
// at /data/config/settings.json so it roams across browsers and devices.

let _settingsCache = null; // in-memory cache to avoid redundant fetches

async function fetchSettings() {
    if (_settingsCache) return _settingsCache;
    try {
        const res = await fetch(`${API_BASE}/api/settings`);
        _settingsCache = await res.json();
    } catch {
        _settingsCache = { theme: 'whodash', pins: [...DEFAULT_PINS], desktopShortcuts: [] };
    }
    return _settingsCache;
}

async function persistSettings(patch) {
    // Apply patch to cache immediately so UI stays snappy
    _settingsCache = { ..._settingsCache, ...patch };
    try {
        await fetch(`${API_BASE}/api/settings`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(patch),
        });
    } catch (err) {
        console.warn('Settings save failed:', err);
    }
}

// ─── Pinned Sidebar Locations ─────────────────────────────────────────────────

const DEFAULT_PINS = [
    { path: '/home',      name: 'Home',      icon: '🏠' },
    { path: '/documents', name: 'Documents', icon: '📄' },
];

let sidebarContextMenu = null;
let sidebarContextTarget = null;

function getPins() {
    return _settingsCache?.pins ?? [...DEFAULT_PINS];
}

function isPinned(path) {
    return getPins().some(p => p.path === path);
}

async function addPin(path, name, icon = '📁') {
    const pins = getPins();
    if (!pins.some(p => p.path === path)) {
        const updated = [...pins, { path, name, icon }];
        await persistSettings({ pins: updated });
        refreshAllSidebars();
    }
}

async function removePin(path) {
    const updated = getPins().filter(p => p.path !== path);
    await persistSettings({ pins: updated });
    refreshAllSidebars();
}

function refreshAllSidebars() {
    windows.forEach(ws => renderSidebarPins(ws.element, ws.id));
}

function renderSidebarPins(windowElement, windowId) {
    const list = windowElement.querySelector('.sidebar-pinned-list');
    if (!list) return;

    list.innerHTML = '';
    const pins = getPins();

    pins.forEach(pin => {
        const item = document.createElement('div');
        item.className = 'sidebar-item';
        item.setAttribute('data-path', pin.path);
        item.innerHTML = `
            <span class="sidebar-icon">${pin.icon}</span>
            <span>${pin.name}</span>
            <button class="sidebar-unpin-btn" title="Unpin from Sidebar">✕</button>
        `;

        // Navigate on click
        item.addEventListener('click', (e) => {
            if (e.target.classList.contains('sidebar-unpin-btn')) return;
            navigateWindow(windowId, pin.path);
        });

        // Unpin button click
        item.querySelector('.sidebar-unpin-btn').addEventListener('click', async (e) => {
            e.stopPropagation();
            await removePin(pin.path);
        });

        // Right-click on sidebar pin
        item.addEventListener('contextmenu', (e) => {
            e.preventDefault();
            e.stopPropagation();
            showSidebarContextMenu(e, pin, windowId);
        });

        list.appendChild(item);
    });

    // Mark active
    updateSidebarActive(windowElement, windowElement.getAttribute('data-path') || '');
}

function updateSidebarActive(windowElement, currentPath) {
    windowElement.querySelectorAll('.sidebar-item').forEach(item => {
        item.classList.toggle('active', item.getAttribute('data-path') === currentPath);
    });
}

function setupSidebarContextMenu() {
    sidebarContextMenu = document.getElementById('sidebar-context-menu');
    if (!sidebarContextMenu) return;

    sidebarContextMenu.querySelector('[data-action="sidebar-navigate"]').addEventListener('click', (e) => {
        e.stopPropagation();
        const target = sidebarContextTarget;
        hideSidebarContextMenu();
        if (target) {
            // Find which window the right-click came from
            const ws = windows.find(w => w.id === target.windowId) || windows[windows.length - 1];
            if (ws) navigateWindow(ws.id, target.path);
        }
    });

    sidebarContextMenu.querySelector('[data-action="sidebar-unpin"]').addEventListener('click', async (e) => {
        e.stopPropagation();
        const target = sidebarContextTarget;
        hideSidebarContextMenu();
        if (target) await removePin(target.path);
    });

    document.addEventListener('click', hideSidebarContextMenu);
}

function showSidebarContextMenu(e, pin, windowId) {
    hideSidebarContextMenu();
    sidebarContextTarget = { ...pin, windowId };
    sidebarContextMenu.classList.remove('hidden');
    positionMenu(sidebarContextMenu, e.pageX, e.pageY);
}

function hideSidebarContextMenu() {
    if (sidebarContextMenu) sidebarContextMenu.classList.add('hidden');
    sidebarContextTarget = null;
}

// ─── Wallpaper ────────────────────────────────────────────────────────────────

const WALLPAPER_IMAGE_EXTS = new Set(['.jpg','.jpeg','.png','.webp','.gif','.bmp']);

function isWallpaperCandidate(item) {
    if (item.isDirectory) return false;
    const ext = item.name.includes('.') ? '.' + item.name.split('.').pop().toLowerCase() : '';
    return WALLPAPER_IMAGE_EXTS.has(ext);
}

function applyWallpaperToDesktop(settings) {
    const desktop = document.getElementById('desktop');
    const fit = settings.wallpaperFit || 'cover';

    if (settings.wallpaperFile) {
        desktop.style.backgroundImage = `url('/api/wallpaper?t=${Date.now()}')`;
        desktop.classList.remove('wallpaper-cover', 'wallpaper-contain', 'wallpaper-center');
        desktop.classList.add(`wallpaper-${fit}`);
    } else {
        desktop.style.backgroundImage = '';
        desktop.classList.remove('wallpaper-cover', 'wallpaper-contain', 'wallpaper-center');
    }
}

function updateWallpaperPreview(settings) {
    const preview = document.getElementById('wallpaper-preview');
    const empty   = preview?.querySelector('.wallpaper-preview-empty');
    const fit = settings.wallpaperFit || 'cover';

    if (settings.wallpaperFile) {
        preview.style.backgroundImage = `url('/api/wallpaper?t=${Date.now()}')`;
        preview.classList.remove('preview-cover', 'preview-contain', 'preview-center');
        preview.classList.add(`preview-${fit}`);
        if (empty) empty.style.display = 'none';
    } else {
        preview.style.backgroundImage = '';
        preview.classList.remove('preview-cover', 'preview-contain', 'preview-center');
        if (empty) empty.style.display = '';
    }
}

function setupWallpaperModal() {
    const modal       = document.getElementById('wallpaper-modal');
    const overlay     = document.getElementById('wallpaper-modal-overlay');
    const closeBtn    = document.getElementById('wallpaper-modal-close');
    const applyBtn    = document.getElementById('wallpaper-apply-btn');
    const clearBtn    = document.getElementById('wallpaper-clear-btn');
    const uploadBtn   = document.getElementById('wallpaper-upload-btn');
    const radios      = modal.querySelectorAll('input[name="wallpaper-fit"]');

    // Live preview when fit mode changes
    radios.forEach(r => r.addEventListener('change', () => {
        const preview = document.getElementById('wallpaper-preview');
        preview.classList.remove('preview-cover', 'preview-contain', 'preview-center');
        preview.classList.add(`preview-${r.value}`);
    }));

    // Upload button
    uploadBtn.addEventListener('click', () => {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = '.jpg,.jpeg,.png,.webp,.gif,.bmp,image/*';
        input.onchange = async (e) => {
            const file = e.target.files[0];
            if (!file) return;
            applyBtn.disabled = true;
            applyBtn.textContent = 'Uploading…';
            try {
                const fd = new FormData();
                fd.append('wallpaper', file);
                const res = await fetch(`${API_BASE}/api/wallpaper/upload`, { method: 'POST', body: fd });
                const data = await res.json();
                if (!res.ok) throw new Error(data.error);
                // Update cache
                _settingsCache.wallpaperFile = data.wallpaperFile;
                updateWallpaperPreview(_settingsCache);
                showToast('🖼️ Wallpaper uploaded — click Apply to set it');
            } catch (err) {
                showAlertModal({ title: 'Upload Failed', message: err.message });
            } finally {
                applyBtn.disabled = false;
                applyBtn.textContent = 'Apply';
            }
        };
        input.click();
    });

    // Apply button
    applyBtn.addEventListener('click', async () => {
        const fit = [...radios].find(r => r.checked)?.value || 'cover';
        await persistSettings({ wallpaperFit: fit });
        applyWallpaperToDesktop(_settingsCache);
        closeWallpaperModal();
        showToast('🖼️ Wallpaper applied');
    });

    // Clear button
    clearBtn.addEventListener('click', async () => {
        const ok = await showConfirmModal({ title: 'Remove Wallpaper', message: 'Remove the current wallpaper?', confirmText: 'Remove', danger: true });
        if (!ok) return;
        try {
            await fetch(`${API_BASE}/api/wallpaper/clear`, { method: 'POST' });
            _settingsCache.wallpaperFile = null;
            _settingsCache.wallpaperFit  = 'cover';
            updateWallpaperPreview(_settingsCache);
            applyWallpaperToDesktop(_settingsCache);
            closeWallpaperModal();
            showToast('🖼️ Wallpaper removed');
        } catch (err) {
            showAlertModal({ title: 'Error', message: 'Failed to remove wallpaper: ' + err.message });
        }
    });

    overlay.addEventListener('click', closeWallpaperModal);
    closeBtn.addEventListener('click', closeWallpaperModal);
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && !modal.classList.contains('hidden')) closeWallpaperModal();
    });
}

function openWallpaperModal() {
    const modal  = document.getElementById('wallpaper-modal');
    const radios = modal.querySelectorAll('input[name="wallpaper-fit"]');
    const fit    = _settingsCache?.wallpaperFit || 'cover';

    radios.forEach(r => { r.checked = (r.value === fit); });
    updateWallpaperPreview(_settingsCache || {});
    modal.classList.remove('hidden');
}

function closeWallpaperModal() {
    document.getElementById('wallpaper-modal').classList.add('hidden');
}

async function setWallpaperFromPath(virtualPath) {
    try {
        showToast('🖼️ Setting wallpaper…', 10000);
        const res  = await fetch(`${API_BASE}/api/wallpaper/set-from-path`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ path: virtualPath })
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error);
        _settingsCache.wallpaperFile = data.wallpaperFile;
        applyWallpaperToDesktop(_settingsCache);
        showToast('🖼️ Wallpaper set! Open Wallpaper settings to adjust fit.');
    } catch (err) {
        showAlertModal({ title: 'Error', message: 'Failed to set wallpaper: ' + err.message });
    }
}

// ─── Drag & Drop ─────────────────────────────────────────────────────────────
//
// Strategy: use the HTML5 DataTransfer API.
//  • dragstart  – record what's being dragged (path, name, isDirectory)
//  • dragover   – highlight valid targets, return false to allow drop
//  • dragleave  – remove highlight
//  • drop       – call the move/copy API then refresh both windows
//  • dragend    – always clean up highlights / ghost
//
// Drop targets:
//   1. A folder item inside any window (move INTO that folder)
//   2. The file-browser pane of a different window (move to that window's path)
//   3. A sidebar location item (move to that location)
//
// We attach listeners centrally via event delegation on #windows-container
// so they cover all current and future windows without re-binding on navigate.

let dndState = {
    items: [],          // array of { path, name, isDirectory, sourceWindowId }
    sourcePath: null,   // directory the drag started from
    ghost: null,        // the floating label element
    folderTarget: null, // currently highlighted folder item
    paneTarget: null,   // currently highlighted file-browser pane
};

function dndInit() {
    // Create ghost element
    const ghost = document.createElement('div');
    ghost.id = 'dnd-ghost';
    ghost.classList.add('hidden');
    document.body.appendChild(ghost);
    dndState.ghost = ghost;

    // Track mouse for ghost position
    document.addEventListener('dragover', dndUpdateGhost, { passive: true });

    // Delegate dragstart/dragend from the windows container
    const wc = document.getElementById('windows-container');
    wc.addEventListener('dragstart', dndOnDragStart);
    wc.addEventListener('dragend',   dndOnDragEnd);

    // Delegate dragover/dragleave/drop on the whole document
    document.addEventListener('dragover',  dndOnDragOver);
    document.addEventListener('dragleave', dndOnDragLeave);
    document.addEventListener('drop',      dndOnDrop);

    // Load persisted shortcuts
    loadDesktopShortcuts();
}

// ─── Desktop Shortcuts ───────────────────────────────────────────────────────

async function loadDesktopShortcuts() {
    const settings = await fetchSettings();
    const shortcuts = settings.desktopShortcuts || [];
    shortcuts.forEach(sc => renderDesktopShortcut(sc));
}

async function saveDesktopShortcuts() {
    const desktop = document.getElementById('desktop');
    const shortcuts = [...desktop.querySelectorAll('.desktop-shortcut')].map(el => ({
        name: el.getAttribute('data-name'),
        path: el.getAttribute('data-path'),
        isDirectory: el.getAttribute('data-is-dir') === 'true',
        type: el.getAttribute('data-type'),
    }));
    await persistSettings({ desktopShortcuts: shortcuts });
}

function addDesktopShortcut(item) {
    // Deduplicate: don't add if same path already exists
    const desktop = document.getElementById('desktop');
    const existing = desktop.querySelector(`.desktop-shortcut[data-path="${CSS.escape(item.path)}"]`);
    if (existing) return;

    const sc = {
        name: item.name,
        path: item.path,
        isDirectory: item.isDirectory,
        type: item.type || 'file',
    };
    renderDesktopShortcut(sc);
    saveDesktopShortcuts();
}

function renderDesktopShortcut(sc) {
    const desktop = document.getElementById('desktop');
    const el = document.createElement('div');
    el.className = 'desktop-shortcut';
    el.setAttribute('data-name', sc.name);
    el.setAttribute('data-path', sc.path);
    el.setAttribute('data-is-dir', String(sc.isDirectory));
    el.setAttribute('data-type', sc.type);

    const icon = sc.isDirectory ? '📁' : (fileIcons[sc.type] || fileIcons.default);
    el.innerHTML = `
        <div class="desktop-shortcut-icon">${icon}</div>
        <div class="desktop-shortcut-name">${escapeHtml(sc.name)}</div>
    `;

    // Single-click selects
    el.addEventListener('click', (e) => {
        e.stopPropagation();
        desktop.querySelectorAll('.desktop-shortcut').forEach(s => s.classList.remove('selected'));
        el.classList.add('selected');
    });

    // Double-click: open folder in new window, or navigate to file's parent
    el.addEventListener('dblclick', () => {
        if (sc.isDirectory) {
            createWindow(sc.path);
        } else {
            // Open the parent directory in a new window
            const parts = sc.path.split('/').filter(Boolean);
            const parentPath = parts.length > 1 ? '/' + parts.slice(0, -1).join('/') : '/' + parts[0];
            createWindow(parentPath);
        }
    });

    // Right-click context menu for shortcut
    el.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        e.stopPropagation();
        showShortcutContextMenu(e, el, sc);
    });

    desktop.appendChild(el);
}

// Deselect shortcuts when clicking empty desktop
document.getElementById('desktop').addEventListener('click', (e) => {
    if (e.target === document.getElementById('desktop')) {
        document.querySelectorAll('.desktop-shortcut.selected').forEach(el => el.classList.remove('selected'));
    }
});

let shortcutContextMenu = null;

function showShortcutContextMenu(e, el, sc) {
    // Remove any old one
    if (shortcutContextMenu) shortcutContextMenu.remove();

    const menu = document.createElement('div');
    menu.className = 'shortcut-context-menu';
    menu.style.cssText = `
        position:fixed;left:${e.clientX}px;top:${e.clientY}px;
        background:var(--surface);border:1px solid var(--border);
        border-radius:8px;box-shadow:0 4px 12px var(--shadow-heavy);
        min-width:180px;z-index:10002;padding:4px 0;
    `;

    const openLabel = sc.isDirectory ? 'Open Folder' : 'Open Parent Folder';
    menu.innerHTML = `
        <div class="context-menu-item" data-action="open"><span class="context-icon">📂</span><span>${openLabel}</span></div>
        <div class="context-divider"></div>
        <div class="context-menu-item" data-action="remove"><span class="context-icon">🗑️</span><span>Remove Shortcut</span></div>
    `;

    menu.querySelector('[data-action="open"]').addEventListener('click', () => {
        menu.remove();
        if (sc.isDirectory) {
            createWindow(sc.path);
        } else {
            const parts = sc.path.split('/').filter(Boolean);
            const parentPath = parts.length > 1 ? '/' + parts.slice(0, -1).join('/') : '/' + parts[0];
            createWindow(parentPath);
        }
    });

    menu.querySelector('[data-action="remove"]').addEventListener('click', () => {
        menu.remove();
        el.remove();
        saveDesktopShortcuts();
    });

    document.body.appendChild(menu);
    shortcutContextMenu = menu;

    // Close on next click
    const closeMenu = () => { menu.remove(); shortcutContextMenu = null; document.removeEventListener('click', closeMenu); };
    setTimeout(() => document.addEventListener('click', closeMenu), 0);
}


function dndOnDragStart(e) {
    const el = e.target.closest('.file-item, .file-card-large, .file-card-small');
    if (!el) return;

    const windowElement = el.closest('.window');
    if (!windowElement) return;

    const windowId = parseInt(windowElement.getAttribute('data-window-id'));
    const ws = windows.find(w => w.id === windowId);
    if (!ws) return;

    // Collect: the item that was clicked + any additionally selected items
    const primaryItem = el._itemData;
    if (!primaryItem) return;

    // Mark as dragging visually
    const allSelected = [...windowElement.querySelectorAll(
        '.file-item.selected, .file-card-large.selected, .file-card-small.selected'
    )];

    // If the dragged element is not selected, drag only it; otherwise drag selection
    let dragEls;
    if (allSelected.includes(el)) {
        dragEls = allSelected;
    } else {
        // Deselect all, select only this item
        allSelected.forEach(s => s.classList.remove('selected'));
        el.classList.add('selected');
        dragEls = [el];
    }

    dndState.items = dragEls
        .map(el => el._itemData)
        .filter(Boolean);

    dndState.sourcePath    = ws.path;
    dndState.sourceWindowId = windowId;

    dragEls.forEach(el => el.classList.add('dnd-dragging'));

    // Show ghost
    const count = dndState.items.length;
    const label = count === 1
        ? `${fileIcons[dndState.items[0].type] || '📄'} ${dndState.items[0].name}`
        : `📦 ${count} items`;
    dndState.ghost.textContent = label;
    dndState.ghost.classList.remove('hidden');

    // Set minimal drag image (1×1 transparent pixel) so the ghost is purely custom
    const img = new Image();
    img.src = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';
    e.dataTransfer.setDragImage(img, 0, 0);

    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', JSON.stringify(dndState.items.map(i => i.path)));
}

function dndUpdateGhost(e) {
    if (dndState.items.length === 0) return;
    dndState.ghost.style.left = e.clientX + 'px';
    dndState.ghost.style.top  = e.clientY + 'px';
}

function dndOnDragOver(e) {
    if (dndState.items.length === 0) return;

    // ── Case 0: hovering over the desktop ────────────────────────────────
    const desktopEl = e.target.closest('#desktop');
    if (desktopEl && !e.target.closest('.window')) {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'link';
        desktopEl.classList.add('dnd-drop-target');
        dndClearFolderTarget();
        dndClearPaneTarget();
        dndClearSidebarTarget();
        return;
    } else {
        document.getElementById('desktop').classList.remove('dnd-drop-target');
    }

    // Check what's under the cursor
    const folderEl = e.target.closest('.file-item, .file-card-large, .file-card-small');
    const paneEl   = e.target.closest('.file-browser');
    const sidebarEl = e.target.closest('.sidebar-item[data-path]');

    // ── Case 1: hovering over a folder item ──────────────────────────────
    if (folderEl) {
        const item = folderEl._itemData;
        if (item && item.isDirectory) {
            // Don't allow drop onto one of the items being dragged
            if (dndState.items.some(i => i.path === item.path)) {
                e.dataTransfer.dropEffect = 'none';
                dndClearPaneTarget();
                dndClearFolderTarget();
                return;
            }
            e.preventDefault();
            e.dataTransfer.dropEffect = 'move';
            if (dndState.folderTarget !== folderEl) {
                dndClearFolderTarget();
                folderEl.classList.add('dnd-folder-target');
                dndState.folderTarget = folderEl;
            }
            dndClearPaneTarget();
            dndClearSidebarTarget();
            return;
        }
    }

    // ── Case 2: hovering over a sidebar location ──────────────────────────
    if (sidebarEl) {
        const destPath = sidebarEl.getAttribute('data-path');
        if (destPath && destPath !== dndState.sourcePath) {
            e.preventDefault();
            e.dataTransfer.dropEffect = 'move';
            if (dndState.sidebarTarget !== sidebarEl) {
                dndClearSidebarTarget();
                sidebarEl.classList.add('dnd-drop-target');
                dndState.sidebarTarget = sidebarEl;
            }
            dndClearFolderTarget();
            dndClearPaneTarget();
            return;
        }
    }

    // ── Case 3: hovering over a file-browser pane ────────────────────────
    if (paneEl) {
        const windowElement = paneEl.closest('.window');
        if (windowElement) {
            const windowId = parseInt(windowElement.getAttribute('data-window-id'));
            const ws = windows.find(w => w.id === windowId);
            if (ws) {
                const destPath = ws.path;
                // Don't highlight if same directory
                if (destPath === dndState.sourcePath && windowId === dndState.sourceWindowId) {
                    e.dataTransfer.dropEffect = 'none';
                    dndClearPaneTarget();
                    dndClearFolderTarget();
                    dndClearSidebarTarget();
                    return;
                }
                e.preventDefault();
                e.dataTransfer.dropEffect = 'move';
                if (dndState.paneTarget !== paneEl) {
                    dndClearPaneTarget();
                    paneEl.classList.add('dnd-drop-target');
                    dndState.paneTarget = paneEl;
                }
                dndClearFolderTarget();
                dndClearSidebarTarget();
                return;
            }
        }
    }

    // Nothing valid under cursor
    dndClearFolderTarget();
    dndClearPaneTarget();
    dndClearSidebarTarget();
}

function dndOnDragLeave(e) {
    // Only clear if we've actually left the element (not entered a child)
    if (dndState.folderTarget && !dndState.folderTarget.contains(e.relatedTarget)) {
        // Handled by dragover re-checking — leave folder highlight until we
        // land somewhere else, to avoid flicker on child elements.
    }
}

async function dndOnDrop(e) {
    if (dndState.items.length === 0) return;
    e.preventDefault();

    // ── Desktop drop → create shortcuts ──────────────────────────────────
    const desktopEl = e.target.closest('#desktop');
    if (desktopEl && !e.target.closest('.window')) {
        desktopEl.classList.remove('dnd-drop-target');
        const itemsToShortcut = [...dndState.items];
        dndCleanup();
        itemsToShortcut.forEach(item => addDesktopShortcut(item));
        return;
    }

    const folderEl  = dndState.folderTarget;
    const paneEl    = dndState.paneTarget;
    const sidebarEl = dndState.sidebarTarget;

    // Snapshot everything we need before cleanup clears state
    const itemsToMove    = [...dndState.items];
    const sourceWindowId = dndState.sourceWindowId;
    const sourcePath     = dndState.sourcePath;

    let destPath = null;
    let destWindowId = null;

    if (folderEl) {
        const item = folderEl._itemData;
        if (item && item.isDirectory) {
            destPath = item.path;
            const windowElement = folderEl.closest('.window');
            if (windowElement) destWindowId = parseInt(windowElement.getAttribute('data-window-id'));
        }
    } else if (sidebarEl) {
        destPath = sidebarEl.getAttribute('data-path');
        const windowElement = sidebarEl.closest('.window');
        if (windowElement) destWindowId = parseInt(windowElement.getAttribute('data-window-id'));
    } else if (paneEl) {
        const windowElement = paneEl.closest('.window');
        if (windowElement) {
            const windowId = parseInt(windowElement.getAttribute('data-window-id'));
            const ws = windows.find(w => w.id === windowId);
            if (ws) {
                destPath = ws.path;
                destWindowId = windowId;
            }
        }
    }

    dndCleanup();

    if (!destPath || destPath === sourcePath) return;

    // Perform moves
    const errors = [];
    for (const item of itemsToMove) {
        // Prevent moving a folder into itself or a descendant
        if (destPath === item.path || destPath.startsWith(item.path + '/')) {
            errors.push(`Cannot move "${item.name}" into itself`);
            continue;
        }
        try {
            await moveItem(item.path, destPath);
        } catch (err) {
            errors.push(`Failed to move "${item.name}": ${err.message}`);
        }
    }

    if (errors.length) showAlertModal({ title: 'Move Errors', message: errors.join('\n') });

    // Refresh source window
    const sourceWs = windows.find(w => w.id === sourceWindowId);
    if (sourceWs) await loadWindowContent(sourceWs.element, sourceWs.path);

    // Refresh destination window (if different window)
    if (destWindowId && destWindowId !== sourceWindowId) {
        const destWs = windows.find(w => w.id === destWindowId);
        if (destWs) await loadWindowContent(destWs.element, destWs.path);
    }
}

function dndOnDragEnd(e) {
    dndCleanup();
}

function dndCleanup() {
    // Remove dragging class from all dragged elements
    document.querySelectorAll('.dnd-dragging').forEach(el => el.classList.remove('dnd-dragging'));
    dndClearFolderTarget();
    dndClearPaneTarget();
    dndClearSidebarTarget();
    document.getElementById('desktop').classList.remove('dnd-drop-target');
    if (dndState.ghost) dndState.ghost.classList.add('hidden');
    // Reset state
    dndState.items = [];
    dndState.sourcePath = null;
}

function dndClearFolderTarget() {
    if (dndState.folderTarget) {
        dndState.folderTarget.classList.remove('dnd-folder-target');
        dndState.folderTarget = null;
    }
}

function dndClearPaneTarget() {
    if (dndState.paneTarget) {
        dndState.paneTarget.classList.remove('dnd-drop-target');
        dndState.paneTarget = null;
    }
}

function dndClearSidebarTarget() {
    if (dndState.sidebarTarget) {
        dndState.sidebarTarget.classList.remove('dnd-drop-target');
        dndState.sidebarTarget = null;
    }
}

// ─── Keyboard Shortcuts ──────────────────────────────────────────────────────

function getActiveWindowState() {
    if (!activeWindowId) return null;
    return windows.find(w => w.id === activeWindowId) || null;
}

function getSelectedItems(windowState) {
    if (!windowState) return [];
    const selectors = '.file-item.selected, .file-card-large.selected, .file-card-small.selected';
    const selected = windowState.element.querySelectorAll(selectors);
    // Each element stores item data via dataset - we reconstruct from DOM
    const items = [];
    selected.forEach(el => {
        const nameEl = el.querySelector('.file-name span:last-child, .file-name');
        const name = nameEl ? nameEl.textContent.trim() : '';
        const isDir = el.querySelector('.file-icon')?.textContent === fileIcons.folder;
        // We need to retrieve the bound item from the element
        const itemData = el._itemData;
        if (itemData) items.push(itemData);
    });
    return items;
}

function selectAllItems(windowState) {
    if (!windowState) return;
    const selectors = '.file-item, .file-card-large, .file-card-small';
    windowState.element.querySelectorAll(selectors).forEach(el => el.classList.add('selected'));
}

function deselectAllItems(windowState) {
    if (!windowState) return;
    const selectors = '.file-item, .file-card-large, .file-card-small';
    windowState.element.querySelectorAll(selectors).forEach(el => el.classList.remove('selected'));
}

async function handleGlobalKeydown(e) {
    // Skip if typing in an input/textarea (except search-input which has its own handler)
    const tag = document.activeElement?.tagName;
    const isSearchFocused = document.activeElement?.classList.contains('search-input');
    if ((tag === 'INPUT' || tag === 'TEXTAREA') && !isSearchFocused) return;

    // Skip if the text editor is open and focus is anywhere inside it
    // (contenteditable elements aren't INPUT/TEXTAREA so the check above misses them)
    const editorPanel = document.getElementById('editor-panel');
    if (editorPanel && !editorPanel.classList.contains('hidden') &&
        editorPanel.contains(document.activeElement)) return;

    const ws = getActiveWindowState();

    // Show keyboard shortcuts help
    if ((e.key === '?' || e.key === 'F1') && !isSearchFocused) {
        e.preventDefault();
        showKeyboardShortcutsOverlay();
        return;
    }

    // Escape: deselect / close overlays
    if (e.key === 'Escape') {
        const overlay = document.getElementById('keyboard-shortcuts-overlay');
        if (!overlay.classList.contains('hidden')) {
            overlay.classList.add('hidden');
            return;
        }
        if (ws) deselectAllItems(ws);
        return;
    }

    // Ctrl combos
    if (e.ctrlKey || e.metaKey) {
        switch (e.key.toLowerCase()) {
            case 'a':
                if (!isSearchFocused) { e.preventDefault(); if (ws) selectAllItems(ws); }
                return;

            case 'c':
                if (!isSearchFocused) {
                    e.preventDefault();
                    if (ws) {
                        const items = getSelectedItems(ws);
                        if (items.length) clipboard = { items, operation: 'copy' };
                    }
                }
                return;

            case 'x':
                if (!isSearchFocused) {
                    e.preventDefault();
                    if (ws) {
                        const items = getSelectedItems(ws);
                        if (items.length) clipboard = { items, operation: 'cut' };
                    }
                }
                return;

            case 'v':
                if (!isSearchFocused) {
                    e.preventDefault();
                    if (ws && clipboard.items.length) {
                        for (const item of clipboard.items) {
                            if (clipboard.operation === 'copy') await copyItem(item.path, ws.path);
                            else await moveItem(item.path, ws.path);
                        }
                        if (clipboard.operation === 'cut') clipboard = { items: [], operation: null };
                        await loadWindowContent(ws.element, ws.path);
                    }
                }
                return;

            case 'f':
                e.preventDefault();
                if (ws) {
                    const si = ws.element.querySelector('.search-input');
                    if (si) { si.focus(); si.select(); }
                }
                return;

            case 'r':
                e.preventDefault();
                if (ws) await loadWindowContent(ws.element, ws.path);
                return;

            case 'w':
                e.preventDefault();
                if (ws) closeWindow(ws.id);
                return;

            case 'm':
                e.preventDefault();
                if (ws) minimizeWindow(ws.id);
                return;

            case 'u':
                e.preventDefault();
                if (ws) handleUpload(ws.id, ws.path);
                return;

            case '1':
                e.preventDefault();
                if (ws) setWindowView(ws.id, 'large-icons');
                return;
            case '2':
                e.preventDefault();
                if (ws) setWindowView(ws.id, 'small-icons');
                return;
            case '3':
                e.preventDefault();
                if (ws) setWindowView(ws.id, 'details');
                return;
        }

        // Ctrl+Shift+N — New Folder
        if (e.shiftKey && e.key.toLowerCase() === 'n') {
            e.preventDefault();
            if (ws) {
                const folderName = await showInputModal({ title: 'New Folder', label: 'Folder name:', confirmText: 'Create' });
                if (folderName) {
                    try {
                        await createFolder(ws.path, folderName);
                        await loadWindowContent(ws.element, ws.path);
                    } catch (err) { showAlertModal({ title: 'Error', message: 'Failed to create folder: ' + err.message }); }
                }
            }
            return;
        }
    }

    // Alt combos (navigation)
    if (e.altKey) {
        if (e.key === 'ArrowLeft' || e.key === 'Left') {
            e.preventDefault();
            if (ws && ws.historyIndex > 0) {
                ws.historyIndex--;
                ws.path = ws.history[ws.historyIndex];
                await loadWindowContent(ws.element, ws.path);
            }
            return;
        }
        if (e.key === 'ArrowRight' || e.key === 'Right') {
            e.preventDefault();
            if (ws && ws.historyIndex < ws.history.length - 1) {
                ws.historyIndex++;
                ws.path = ws.history[ws.historyIndex];
                await loadWindowContent(ws.element, ws.path);
            }
            return;
        }
        if (e.key === 'ArrowUp' || e.key === 'Up') {
            e.preventDefault();
            if (ws) {
                const parts = ws.path.split('/').filter(Boolean);
                if (parts.length > 1) {
                    navigateWindow(ws.id, '/' + parts.slice(0, -1).join('/'));
                }
            }
            return;
        }
    }

    // No modifier
    switch (e.key) {
        case 'F5':
            e.preventDefault();
            if (ws) await loadWindowContent(ws.element, ws.path);
            return;

        case 'F11':
            e.preventDefault();
            if (ws) toggleMaximize(ws.id);
            return;

        case 'Backspace':
            if (isSearchFocused) return;
            e.preventDefault();
            if (ws && ws.historyIndex > 0) {
                ws.historyIndex--;
                ws.path = ws.history[ws.historyIndex];
                await loadWindowContent(ws.element, ws.path);
            }
            return;

        case 'Delete':
            if (isSearchFocused) return;
            e.preventDefault();
            if (ws) {
                const items = getSelectedItems(ws);
                if (items.length) {
                    await handleBulkDelete(items, ws.id);
                }
            }
            return;

        case 'F2':
            if (ws) {
                const items = getSelectedItems(ws);
                if (items.length === 1) {
                    const newName = await showInputModal({ title: 'Rename', label: 'New name:', value: items[0].name, confirmText: 'Rename' });
                    if (newName && newName !== items[0].name) {
                        try {
                            await renameItem(items[0].path, newName);
                            await loadWindowContent(ws.element, ws.path);
                        } catch (err) { showAlertModal({ title: 'Error', message: 'Rename failed: ' + err.message }); }
                    }
                }
            }
            return;

        case 'Enter':
            if (isSearchFocused) return;
            if (ws) {
                const items = getSelectedItems(ws);
                if (items.length === 1) openItemDefault(items[0], ws.id);
            }
            return;
    }
}

// ─── Keyboard Shortcuts Overlay ──────────────────────────────────────────────

function setupKeyboardShortcutsOverlay() {
    const overlay = document.getElementById('keyboard-shortcuts-overlay');
    if (!overlay) return;

    overlay.querySelector('.ks-close-btn').addEventListener('click', () => {
        overlay.classList.add('hidden');
    });

    overlay.addEventListener('click', (e) => {
        if (e.target === overlay) overlay.classList.add('hidden');
    });
}

function showKeyboardShortcutsOverlay() {
    document.getElementById('keyboard-shortcuts-overlay')?.classList.remove('hidden');
}