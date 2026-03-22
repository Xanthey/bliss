const express = require('express');
const path = require('path');
const fs = require('fs').promises;
const fsSync = require('fs');
const cors = require('cors');
const multer = require('multer');
const archiver = require('archiver');
const unzipper = require('unzipper');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '../')));

// Configure multer for file uploads
const upload = multer({ dest: '/tmp/uploads/' });

// Storage configuration - maps virtual paths to actual file system paths.
// STORAGE_HOME / STORAGE_DOCUMENTS / STORAGE_DOWNLOADS are fixed named mounts.
// STORAGE_1, STORAGE_2, ... STORAGE_N are registered dynamically — add as many
// as you like in your docker-compose.yml without touching this file.
// The virtual path is derived from the last segment of the real path:
//   e.g. STORAGE_1=/data/dalaran  →  virtual path /dalaran
const storageMounts = {
    '/home':      process.env.STORAGE_HOME      || '/data/home',
    '/documents': process.env.STORAGE_DOCUMENTS || '/data/documents',
    '/downloads': process.env.STORAGE_DOWNLOADS || '/data/downloads',
};

let _storageIdx = 1;
while (process.env[`STORAGE_${_storageIdx}`]) {
    const realPath   = process.env[`STORAGE_${_storageIdx}`];
    const virtualKey = '/' + realPath.split('/').filter(Boolean).pop();
    storageMounts[virtualKey] = realPath;
    _storageIdx++;
}

// Helper function to resolve virtual path to real path
function resolveVirtualPath(virtualPath) {
    // Find the matching mount point
    for (const [mountPoint, realPath] of Object.entries(storageMounts)) {
        if (virtualPath === mountPoint) {
            return realPath;
        }
        if (virtualPath.startsWith(mountPoint + '/')) {
            const relativePath = virtualPath.slice(mountPoint.length + 1);
            return path.join(realPath, relativePath);
        }
    }
    return null;
}

// Helper function to get file/folder info
async function getFileInfo(filePath, virtualBasePath, name) {
    try {
        const stats = await fs.stat(filePath);
        const isDirectory = stats.isDirectory();

        // Resolve numeric uid to username. Falls back to the uid string if the
        // user doesn't exist on this system (common in Docker containers).
        let owner = String(stats.uid);
        try {
            const { execSync } = require('child_process');
            const result = execSync(`id -nu ${stats.uid} 2>/dev/null`, { encoding: 'utf8', timeout: 500 }).trim();
            if (result) owner = result;
        } catch (_) { /* leave as uid */ }

        return {
            name: name,
            type: isDirectory ? 'folder' : getFileType(name),
            size: isDirectory ? '—' : formatFileSize(stats.size),
            sizeBytes: stats.size,
            modified: formatDate(stats.mtime),
            modifiedTimestamp: stats.mtime.getTime(),
            isDirectory: isDirectory,
            owner: owner,
            path: path.join(virtualBasePath, name)
        };
    } catch (error) {
        console.error(`Error getting info for ${filePath}:`, error);
        return null;
    }
}

// Helper function to determine file type
function getFileType(filename) {
    const ext = path.extname(filename).toLowerCase();
    const typeMap = {
        '.pdf': 'pdf',
        '.doc': 'document',
        '.docx': 'document',
        '.txt': 'text',
        '.md': 'text',
        '.ppt': 'presentation',
        '.pptx': 'presentation',
        '.xls': 'spreadsheet',
        '.xlsx': 'spreadsheet',
        '.csv': 'spreadsheet',
        '.jpg': 'image',
        '.jpeg': 'image',
        '.png': 'image',
        '.gif': 'image',
        '.webp': 'image',
        '.svg': 'image',
        '.mp4': 'video',
        '.avi': 'video',
        '.mov': 'video',
        '.mp3': 'audio',
        '.wav': 'audio',
        '.zip': 'archive',
        '.rar': 'archive',
        '.7z': 'archive',
        '.tar': 'archive',
        '.gz': 'archive',
        '.exe': 'executable',
        '.msi': 'executable',
        '.sh': 'executable',
    };
    return typeMap[ext] || 'file';
}

// Helper function to format file size
function formatFileSize(bytes) {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
}

// Helper function to format date
function formatDate(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    return `${year}-${month}-${day} ${hours}:${minutes}`;
}

// API Routes

// Get list of available storage locations
app.get('/api/locations', (req, res) => {
    const locations = Object.keys(storageMounts).map(virtualPath => {
        const name = virtualPath.split('/').pop() || 'root';
        return {
            path: virtualPath,
            name: name.charAt(0).toUpperCase() + name.slice(1),
            available: fsSync.existsSync(storageMounts[virtualPath])
        };
    });
    res.json({ locations });
});

// List directory contents
app.get('/api/list', async (req, res) => {
    try {
        const virtualPath = req.query.path || '/home';
        const realPath = resolveVirtualPath(virtualPath);
        
        if (!realPath) {
            return res.status(400).json({ error: 'Invalid path' });
        }

        // Check if path exists
        try {
            await fs.access(realPath);
        } catch (error) {
            return res.status(404).json({ error: 'Path not found', virtualPath, realPath });
        }

        // Read directory
        const entries = await fs.readdir(realPath);
        
        // Get info for each entry
        const items = await Promise.all(
            entries.map(async (entry) => {
                const fullPath = path.join(realPath, entry);
                return getFileInfo(fullPath, virtualPath, entry);
            })
        );

        // Filter out any null entries (errors)
        const validItems = items.filter(item => item !== null);

        // Sort: folders first, then by name
        validItems.sort((a, b) => {
            if (a.isDirectory && !b.isDirectory) return -1;
            if (!a.isDirectory && b.isDirectory) return 1;
            return a.name.localeCompare(b.name);
        });

        res.json({
            path: virtualPath,
            name: path.basename(virtualPath) || 'Home',
            items: validItems
        });

    } catch (error) {
        console.error('Error listing directory:', error);
        res.status(500).json({ error: 'Failed to list directory', details: error.message });
    }
});

// Download a file
app.get('/api/download', async (req, res) => {
    try {
        const virtualPath = req.query.path;
        
        if (!virtualPath) {
            return res.status(400).json({ error: 'Path is required' });
        }

        const realPath = resolveVirtualPath(virtualPath);
        
        if (!realPath) {
            return res.status(400).json({ error: 'Invalid path' });
        }

        // Check if file exists
        try {
            const stats = await fs.stat(realPath);
            if (stats.isDirectory()) {
                return res.status(400).json({ error: 'Cannot download a directory' });
            }
        } catch (error) {
            return res.status(404).json({ error: 'File not found' });
        }

        // Send file
        res.download(realPath, path.basename(realPath));

    } catch (error) {
        console.error('Error downloading file:', error);
        res.status(500).json({ error: 'Failed to download file', details: error.message });
    }
});

// Upload files
app.post('/api/upload', upload.array('files'), async (req, res) => {
    try {
        const virtualPath = req.body.path;
        
        if (!virtualPath) {
            return res.status(400).json({ error: 'Path is required' });
        }

        const realPath = resolveVirtualPath(virtualPath);
        
        if (!realPath) {
            return res.status(400).json({ error: 'Invalid path' });
        }

        // Check if directory exists
        try {
            await fs.access(realPath);
        } catch (error) {
            return res.status(404).json({ error: 'Directory not found' });
        }

        // Move uploaded files to destination
        // Use copyFile+unlink instead of rename to handle cross-device moves
        // (multer temp dir /tmp is on a different device than the /data volume mounts)
        const uploadedFiles = [];
        for (const file of req.files) {
            const destPath = path.join(realPath, file.originalname);
            await fs.copyFile(file.path, destPath);
            await fs.unlink(file.path);
            uploadedFiles.push(file.originalname);
        }

        res.json({ 
            success: true, 
            message: `Uploaded ${uploadedFiles.length} file(s)`,
            files: uploadedFiles 
        });

    } catch (error) {
        console.error('Error uploading files:', error);
        res.status(500).json({ error: 'Failed to upload files', details: error.message });
    }
});

// Create folder
app.post('/api/create-folder', express.json(), async (req, res) => {
    try {
        const { path: virtualPath, name } = req.body;
        
        if (!virtualPath || !name) {
            return res.status(400).json({ error: 'Path and name are required' });
        }

        // Validate folder name
        if (name.includes('/') || name.includes('\\') || name === '.' || name === '..') {
            return res.status(400).json({ error: 'Invalid folder name' });
        }

        const realPath = resolveVirtualPath(virtualPath);
        
        if (!realPath) {
            return res.status(400).json({ error: 'Invalid path' });
        }

        const newFolderPath = path.join(realPath, name);

        // Check if already exists
        try {
            await fs.access(newFolderPath);
            return res.status(400).json({ error: 'Folder already exists' });
        } catch (error) {
            // Folder doesn't exist, which is what we want
        }

        // Create folder
        await fs.mkdir(newFolderPath);

        res.json({ 
            success: true, 
            message: `Created folder: ${name}`,
            path: path.join(virtualPath, name)
        });

    } catch (error) {
        console.error('Error creating folder:', error);
        res.status(500).json({ error: 'Failed to create folder', details: error.message });
    }
});

// Rename file or folder
app.post('/api/rename', express.json(), async (req, res) => {
    try {
        const { path: virtualPath, newName } = req.body;
        
        if (!virtualPath || !newName) {
            return res.status(400).json({ error: 'Path and newName are required' });
        }

        // Validate new name
        if (newName.includes('/') || newName.includes('\\') || newName === '.' || newName === '..') {
            return res.status(400).json({ error: 'Invalid name' });
        }

        const realPath = resolveVirtualPath(virtualPath);
        
        if (!realPath) {
            return res.status(400).json({ error: 'Invalid path' });
        }

        // Check if source exists
        try {
            await fs.access(realPath);
        } catch (error) {
            return res.status(404).json({ error: 'File or folder not found' });
        }

        const parentDir = path.dirname(realPath);
        const newRealPath = path.join(parentDir, newName);

        // Check if target already exists
        try {
            await fs.access(newRealPath);
            return res.status(400).json({ error: 'A file or folder with that name already exists' });
        } catch (error) {
            // Target doesn't exist, which is what we want
        }

        // Rename
        await fs.rename(realPath, newRealPath);

        const virtualParent = path.dirname(virtualPath);
        const newVirtualPath = path.join(virtualParent, newName);

        res.json({ 
            success: true, 
            message: `Renamed to: ${newName}`,
            newPath: newVirtualPath
        });

    } catch (error) {
        console.error('Error renaming:', error);
        res.status(500).json({ error: 'Failed to rename', details: error.message });
    }
});

// Delete file or folder
app.post('/api/delete', express.json(), async (req, res) => {
    try {
        const { path: virtualPath } = req.body;
        
        if (!virtualPath) {
            return res.status(400).json({ error: 'Path is required' });
        }

        const realPath = resolveVirtualPath(virtualPath);
        
        if (!realPath) {
            return res.status(400).json({ error: 'Invalid path' });
        }

        // Check if exists
        let stats;
        try {
            stats = await fs.stat(realPath);
        } catch (error) {
            return res.status(404).json({ error: 'File or folder not found' });
        }

        // Delete
        if (stats.isDirectory()) {
            await fs.rm(realPath, { recursive: true, force: true });
        } else {
            await fs.unlink(realPath);
        }

        res.json({ 
            success: true, 
            message: `Deleted: ${path.basename(virtualPath)}`,
            isDirectory: stats.isDirectory()
        });

    } catch (error) {
        console.error('Error deleting:', error);
        res.status(500).json({ error: 'Failed to delete', details: error.message });
    }
});

// Copy file or folder
app.post('/api/copy', express.json(), async (req, res) => {
    try {
        const { sourcePath: virtualSourcePath, destPath: virtualDestPath } = req.body;
        
        if (!virtualSourcePath || !virtualDestPath) {
            return res.status(400).json({ error: 'sourcePath and destPath are required' });
        }

        const realSourcePath = resolveVirtualPath(virtualSourcePath);
        const realDestPath = resolveVirtualPath(virtualDestPath);
        
        if (!realSourcePath || !realDestPath) {
            return res.status(400).json({ error: 'Invalid path' });
        }

        // Check if source exists
        let stats;
        try {
            stats = await fs.stat(realSourcePath);
        } catch (error) {
            return res.status(404).json({ error: 'Source not found' });
        }

        const sourceName = path.basename(realSourcePath);
        const finalDestPath = path.join(realDestPath, sourceName);

        // Copy
        if (stats.isDirectory()) {
            await fs.cp(realSourcePath, finalDestPath, { recursive: true });
        } else {
            await fs.copyFile(realSourcePath, finalDestPath);
        }

        res.json({ 
            success: true, 
            message: `Copied: ${sourceName}`,
            newPath: path.join(virtualDestPath, sourceName)
        });

    } catch (error) {
        console.error('Error copying:', error);
        res.status(500).json({ error: 'Failed to copy', details: error.message });
    }
});

// Move file or folder
app.post('/api/move', express.json(), async (req, res) => {
    try {
        const { sourcePath: virtualSourcePath, destPath: virtualDestPath } = req.body;
        
        if (!virtualSourcePath || !virtualDestPath) {
            return res.status(400).json({ error: 'sourcePath and destPath are required' });
        }

        const realSourcePath = resolveVirtualPath(virtualSourcePath);
        const realDestPath = resolveVirtualPath(virtualDestPath);
        
        if (!realSourcePath || !realDestPath) {
            return res.status(400).json({ error: 'Invalid path' });
        }

        // Check if source exists
        let sourceStats;
        try {
            sourceStats = await fs.stat(realSourcePath);
        } catch (error) {
            return res.status(404).json({ error: 'Source not found' });
        }

        // Ensure destination directory exists
        try {
            const destStats = await fs.stat(realDestPath);
            if (!destStats.isDirectory()) {
                return res.status(400).json({ error: 'Destination is not a directory' });
            }
        } catch (error) {
            return res.status(404).json({ error: 'Destination directory not found' });
        }

        const sourceName = path.basename(realSourcePath);
        const finalDestPath = path.join(realDestPath, sourceName);

        // Check destination doesn't already exist
        try {
            await fs.access(finalDestPath);
            return res.status(400).json({ error: `"${sourceName}" already exists in destination` });
        } catch (_) { /* good — doesn't exist */ }

        // Try atomic rename first (works within same filesystem/mount)
        try {
            await fs.rename(realSourcePath, finalDestPath);
        } catch (renameErr) {
            // EXDEV = cross-device / cross-mount; fall back to copy + delete
            if (renameErr.code === 'EXDEV') {
                if (sourceStats.isDirectory()) {
                    await fs.cp(realSourcePath, finalDestPath, { recursive: true });
                } else {
                    await fs.copyFile(realSourcePath, finalDestPath);
                }
                // Delete source after successful copy
                if (sourceStats.isDirectory()) {
                    await fs.rm(realSourcePath, { recursive: true, force: true });
                } else {
                    await fs.unlink(realSourcePath);
                }
            } else {
                throw renameErr;
            }
        }

        res.json({ 
            success: true, 
            message: `Moved: ${sourceName}`,
            newPath: path.join(virtualDestPath, sourceName)
        });

    } catch (error) {
        console.error('Error moving:', error);
        res.status(500).json({ error: 'Failed to move', details: error.message });
    }
});

// Search files and folders recursively
app.get('/api/search', async (req, res) => {
    try {
        const { query, path: virtualPath = '/' } = req.query;

        if (!query || query.trim().length < 1) {
            return res.status(400).json({ error: 'Query is required' });
        }

        const searchQuery = query.trim().toLowerCase();
        const results = [];

        // Determine which mounts to search
        const mountsToSearch = [];
        if (virtualPath === '/') {
            // Search all mounts
            for (const [mountPoint, realPath] of Object.entries(storageMounts)) {
                if (fsSync.existsSync(realPath)) {
                    mountsToSearch.push({ mountPoint, realPath });
                }
            }
        } else {
            const realPath = resolveVirtualPath(virtualPath);
            if (realPath && fsSync.existsSync(realPath)) {
                mountsToSearch.push({ mountPoint: virtualPath, realPath });
            }
        }

        // Recursive search function
        async function searchDir(dirPath, virtualBase, depth = 0) {
            if (depth > 10) return; // Limit depth to avoid infinite loops
            try {
                const entries = await fs.readdir(dirPath);
                for (const entry of entries) {
                    const fullPath = path.join(dirPath, entry);
                    const virtualEntryPath = path.join(virtualBase, entry);

                    if (entry.toLowerCase().includes(searchQuery)) {
                        const info = await getFileInfo(fullPath, virtualBase, entry);
                        if (info) results.push(info);
                    }

                    // Recurse into directories (limit results to 200)
                    if (results.length < 200) {
                        try {
                            const stats = await fs.stat(fullPath);
                            if (stats.isDirectory()) {
                                await searchDir(fullPath, virtualEntryPath, depth + 1);
                            }
                        } catch (e) { /* skip inaccessible dirs */ }
                    }
                }
            } catch (e) { /* skip inaccessible dirs */ }
        }

        for (const { mountPoint, realPath } of mountsToSearch) {
            await searchDir(realPath, mountPoint);
            if (results.length >= 200) break;
        }

        // Sort: folders first, then alphabetical
        results.sort((a, b) => {
            if (a.isDirectory && !b.isDirectory) return -1;
            if (!a.isDirectory && b.isDirectory) return 1;
            return a.name.localeCompare(b.name);
        });

        res.json({ query, results, total: results.length });

    } catch (error) {
        console.error('Error searching:', error);
        res.status(500).json({ error: 'Search failed', details: error.message });
    }
});

// ── Phase 4 Endpoints ─────────────────────────────────────────────────────────

// Write / save file contents (text editor)
app.post('/api/write', express.json({ limit: '10mb' }), async (req, res) => {
    try {
        const { path: virtualPath, content } = req.body;
        if (!virtualPath) return res.status(400).json({ error: 'path is required' });
        if (content === undefined || content === null) return res.status(400).json({ error: 'content is required' });

        const realPath = resolveVirtualPath(virtualPath);
        if (!realPath) return res.status(400).json({ error: 'Invalid path' });

        // Don't allow writing to directories
        try {
            const stats = await fs.stat(realPath);
            if (stats.isDirectory()) return res.status(400).json({ error: 'Cannot write to a directory' });
        } catch {
            // File doesn't exist yet — that's fine, we'll create it
        }

        await fs.writeFile(realPath, content, 'utf8');
        res.json({ success: true });
    } catch (error) {
        console.error('Error writing file:', error);
        res.status(500).json({ error: 'Failed to write file', details: error.message });
    }
});

// Preview file contents (text, image as base64, PDF as base64)
app.get('/api/preview', async (req, res) => {
    try {
        const virtualPath = req.query.path;
        if (!virtualPath) return res.status(400).json({ error: 'Path is required' });

        const realPath = resolveVirtualPath(virtualPath);
        if (!realPath) return res.status(400).json({ error: 'Invalid path' });

        let stats;
        try {
            stats = await fs.stat(realPath);
        } catch {
            return res.status(404).json({ error: 'File not found' });
        }

        if (stats.isDirectory()) return res.status(400).json({ error: 'Cannot preview a directory' });

        const ext = path.extname(virtualPath).toLowerCase();
        const TEXT_EXTS = new Set(['.txt','.md','.csv','.json','.xml','.html','.htm','.js','.ts','.css','.sh','.yaml','.yml','.log','.ini','.cfg','.conf','.py','.rb','.java','.c','.cpp','.h','.rs','.go','.sql']);
        const IMAGE_EXTS = new Set(['.jpg','.jpeg','.png','.gif','.webp','.svg','.bmp','.ico']);
        const PDF_EXTS = new Set(['.pdf']);

        if (TEXT_EXTS.has(ext)) {
            // Read up to 512KB of text
            const MAX = 512 * 1024;
            const buf = Buffer.alloc(Math.min(stats.size, MAX));
            const fd = fsSync.openSync(realPath, 'r');
            const bytesRead = fsSync.readSync(fd, buf, 0, buf.length, 0);
            fsSync.closeSync(fd);
            const text = buf.slice(0, bytesRead).toString('utf8');
            const truncated = stats.size > MAX;
            return res.json({ type: 'text', ext, text, truncated, size: stats.size });
        }

        if (IMAGE_EXTS.has(ext)) {
            // For SVG serve as text, others as base64
            if (ext === '.svg') {
                const text = await fs.readFile(realPath, 'utf8');
                return res.json({ type: 'image', ext, mimeType: 'image/svg+xml', data: text, isSvg: true });
            }
            const mimeMap = { '.jpg':'image/jpeg','.jpeg':'image/jpeg','.png':'image/png','.gif':'image/gif','.webp':'image/webp','.bmp':'image/bmp','.ico':'image/x-icon' };
            // Stream directly for large images
            res.setHeader('Content-Type', mimeMap[ext] || 'application/octet-stream');
            res.setHeader('X-Preview-Type', 'image-stream');
            fsSync.createReadStream(realPath).pipe(res);
            return;
        }

        if (PDF_EXTS.has(ext)) {
            res.setHeader('Content-Type', 'application/pdf');
            res.setHeader('X-Preview-Type', 'pdf-stream');
            res.setHeader('Content-Disposition', 'inline');
            fsSync.createReadStream(realPath).pipe(res);
            return;
        }

        // Unknown type — try as text, fall back to binary info
        if (stats.size < 256 * 1024) {
            try {
                const text = await fs.readFile(realPath, 'utf8');
                return res.json({ type: 'text', ext, text, truncated: false, size: stats.size });
            } catch {}
        }
        return res.json({ type: 'binary', ext, size: stats.size, name: path.basename(virtualPath) });

    } catch (error) {
        console.error('Error previewing file:', error);
        res.status(500).json({ error: 'Preview failed', details: error.message });
    }
});

// Bulk delete
app.post('/api/bulk-delete', express.json(), async (req, res) => {
    try {
        const { paths } = req.body;
        if (!Array.isArray(paths) || paths.length === 0) return res.status(400).json({ error: 'paths array is required' });

        const results = [];
        for (const virtualPath of paths) {
            const realPath = resolveVirtualPath(virtualPath);
            if (!realPath) { results.push({ path: virtualPath, success: false, error: 'Invalid path' }); continue; }
            try {
                const stats = await fs.stat(realPath);
                if (stats.isDirectory()) await fs.rm(realPath, { recursive: true, force: true });
                else await fs.unlink(realPath);
                results.push({ path: virtualPath, success: true });
            } catch (err) {
                results.push({ path: virtualPath, success: false, error: err.message });
            }
        }
        res.json({ results, deleted: results.filter(r => r.success).length, failed: results.filter(r => !r.success).length });
    } catch (error) {
        res.status(500).json({ error: 'Bulk delete failed', details: error.message });
    }
});

// Bulk move
app.post('/api/bulk-move', express.json(), async (req, res) => {
    try {
        const { paths, destPath: virtualDestPath } = req.body;
        if (!Array.isArray(paths) || !virtualDestPath) return res.status(400).json({ error: 'paths and destPath are required' });

        const realDestPath = resolveVirtualPath(virtualDestPath);
        if (!realDestPath) return res.status(400).json({ error: 'Invalid destination path' });

        const results = [];
        for (const virtualPath of paths) {
            const realSourcePath = resolveVirtualPath(virtualPath);
            if (!realSourcePath) { results.push({ path: virtualPath, success: false, error: 'Invalid path' }); continue; }
            try {
                const sourceName = path.basename(realSourcePath);
                const finalDest = path.join(realDestPath, sourceName);
                try {
                    await fs.rename(realSourcePath, finalDest);
                } catch (renameErr) {
                    if (renameErr.code === 'EXDEV') {
                        const stats = await fs.stat(realSourcePath);
                        if (stats.isDirectory()) await fs.cp(realSourcePath, finalDest, { recursive: true });
                        else await fs.copyFile(realSourcePath, finalDest);
                        if ((await fs.stat(realSourcePath)).isDirectory()) await fs.rm(realSourcePath, { recursive: true, force: true });
                        else await fs.unlink(realSourcePath);
                    } else throw renameErr;
                }
                results.push({ path: virtualPath, success: true, newPath: path.join(virtualDestPath, sourceName) });
            } catch (err) {
                results.push({ path: virtualPath, success: false, error: err.message });
            }
        }
        res.json({ results, moved: results.filter(r => r.success).length, failed: results.filter(r => !r.success).length });
    } catch (error) {
        res.status(500).json({ error: 'Bulk move failed', details: error.message });
    }
});

// Bulk copy
app.post('/api/bulk-copy', express.json(), async (req, res) => {
    try {
        const { paths, destPath: virtualDestPath } = req.body;
        if (!Array.isArray(paths) || !virtualDestPath) return res.status(400).json({ error: 'paths and destPath are required' });

        const realDestPath = resolveVirtualPath(virtualDestPath);
        if (!realDestPath) return res.status(400).json({ error: 'Invalid destination path' });

        const results = [];
        for (const virtualPath of paths) {
            const realSourcePath = resolveVirtualPath(virtualPath);
            if (!realSourcePath) { results.push({ path: virtualPath, success: false, error: 'Invalid path' }); continue; }
            try {
                const sourceName = path.basename(realSourcePath);
                const finalDest = path.join(realDestPath, sourceName);
                const stats = await fs.stat(realSourcePath);
                if (stats.isDirectory()) await fs.cp(realSourcePath, finalDest, { recursive: true });
                else await fs.copyFile(realSourcePath, finalDest);
                results.push({ path: virtualPath, success: true, newPath: path.join(virtualDestPath, sourceName) });
            } catch (err) {
                results.push({ path: virtualPath, success: false, error: err.message });
            }
        }
        res.json({ results, copied: results.filter(r => r.success).length, failed: results.filter(r => !r.success).length });
    } catch (error) {
        res.status(500).json({ error: 'Bulk copy failed', details: error.message });
    }
});

// Create ZIP archive from a list of paths
app.post('/api/zip', express.json(), async (req, res) => {
    try {
        const { paths, destPath: virtualDestPath, archiveName } = req.body;
        console.log('[ZIP] Request:', { paths, virtualDestPath, archiveName });

        if (!Array.isArray(paths) || paths.length === 0 || !virtualDestPath) {
            return res.status(400).json({ error: 'paths and destPath are required' });
        }

        const realDestPath = resolveVirtualPath(virtualDestPath);
        if (!realDestPath) return res.status(400).json({ error: 'Invalid destination path' });

        const safeName = (archiveName || 'archive')
            .replace(/[^a-zA-Z0-9_\-\.]/g, '_')
            .replace(/\.zip$/i, '') + '.zip';
        const zipFilePath = path.join(realDestPath, safeName);

        // Resolve and validate all source paths
        const realSources = [];
        for (const vp of paths) {
            const rp = resolveVirtualPath(vp);
            if (!rp) return res.status(400).json({ error: `Invalid path: ${vp}` });
            try { await fs.access(rp); } catch {
                return res.status(404).json({ error: `Not found: ${vp}` });
            }
            realSources.push({ virtualPath: vp, realPath: rp, name: path.basename(rp) });
        }

        // Create zip using archiver (pure Node, no system binaries needed)
        await new Promise((resolve, reject) => {
            const output = fsSync.createWriteStream(zipFilePath);
            const archive = archiver('zip', { zlib: { level: 6 } });

            output.on('close', resolve);
            archive.on('error', reject);
            archive.pipe(output);

            for (const source of realSources) {
                const stat = fsSync.statSync(source.realPath);
                if (stat.isDirectory()) {
                    archive.directory(source.realPath, source.name);
                } else {
                    archive.file(source.realPath, { name: source.name });
                }
            }

            archive.finalize();
        });

        const virtualZipPath = path.join(virtualDestPath, safeName);
        res.json({ success: true, message: `Created archive: ${safeName}`, path: virtualZipPath });

    } catch (error) {
        console.error('[ZIP] Error creating zip:', error.message, error.stack);
        res.status(500).json({ error: 'Failed to create archive', details: error.message });
    }
});

// Extract ZIP archive
app.post('/api/unzip', express.json(), async (req, res) => {
    try {
        const { path: virtualPath, destPath: virtualDestPath } = req.body;
        if (!virtualPath) return res.status(400).json({ error: 'path is required' });

        const realPath = resolveVirtualPath(virtualPath);
        if (!realPath) return res.status(400).json({ error: 'Invalid path' });

        const zipName = path.basename(realPath, path.extname(realPath));
        const realDest = virtualDestPath
            ? resolveVirtualPath(virtualDestPath)
            : path.join(path.dirname(realPath), zipName);

        if (!realDest) return res.status(400).json({ error: 'Invalid destination path' });

        try { await fs.access(realPath); } catch {
            return res.status(404).json({ error: 'Archive not found' });
        }

        await fs.mkdir(realDest, { recursive: true });

        // Extract using unzipper (pure Node, no system binaries needed)
        await new Promise((resolve, reject) => {
            fsSync.createReadStream(realPath)
                .pipe(unzipper.Extract({ path: realDest }))
                .on('close', resolve)
                .on('error', reject);
        });

        const virtualDest = virtualDestPath || (() => {
            const parentVirtual = path.dirname(virtualPath);
            return path.join(parentVirtual, zipName);
        })();

        res.json({ success: true, message: `Extracted to: ${path.basename(realDest)}`, destPath: virtualDest });

    } catch (error) {
        console.error('Error extracting zip:', error);
        res.status(500).json({ error: 'Failed to extract archive', details: error.message });
    }
});

// Get file permissions
app.get('/api/permissions', async (req, res) => {
    try {
        const virtualPath = req.query.path;
        if (!virtualPath) return res.status(400).json({ error: 'Path is required' });

        const realPath = resolveVirtualPath(virtualPath);
        if (!realPath) return res.status(400).json({ error: 'Invalid path' });

        const stats = await fs.stat(realPath);
        const mode = stats.mode;

        // Parse permission bits
        const parsePerms = (bits) => ({
            read:    !!(bits & 4),
            write:   !!(bits & 2),
            execute: !!(bits & 1),
        });

        const owner = parsePerms((mode >> 6) & 7);
        const group = parsePerms((mode >> 3) & 7);
        const other = parsePerms(mode & 7);

        const octal = (mode & 0o777).toString(8).padStart(3, '0');
        const symbolic = [
            owner.read?'r':'-', owner.write?'w':'-', owner.execute?'x':'-',
            group.read?'r':'-', group.write?'w':'-', group.execute?'x':'-',
            other.read?'r':'-', other.write?'w':'-', other.execute?'x':'-',
        ].join('');

        res.json({
            path: virtualPath,
            octal,
            symbolic,
            owner, group, other,
            isDirectory: stats.isDirectory(),
            uid: stats.uid,
            gid: stats.gid,
        });

    } catch (error) {
        console.error('Error getting permissions:', error);
        res.status(500).json({ error: 'Failed to get permissions', details: error.message });
    }
});

// ─── Properties (size + owner info) ──────────────────────────────────────────

// Helper: recursively compute directory size
async function getDirSize(dirPath) {
    let total = 0;
    try {
        const entries = await fs.readdir(dirPath, { withFileTypes: true });
        for (const entry of entries) {
            const full = path.join(dirPath, entry.name);
            if (entry.isDirectory()) {
                total += await getDirSize(full);
            } else {
                try {
                    const s = await fs.stat(full);
                    total += s.size;
                } catch { /* ignore */ }
            }
        }
    } catch { /* ignore */ }
    return total;
}

// Helper: look up username from uid by reading /etc/passwd
async function resolveUserName(uid) {
    try {
        const passwd = await fs.readFile('/etc/passwd', 'utf8');
        for (const line of passwd.split('\n')) {
            const parts = line.split(':');
            if (parts.length >= 3 && parseInt(parts[2]) === uid) return parts[0];
        }
    } catch { /* ignore */ }
    return null;
}

// Helper: look up group name from gid by reading /etc/group
async function resolveGroupName(gid) {
    try {
        const groups = await fs.readFile('/etc/group', 'utf8');
        for (const line of groups.split('\n')) {
            const parts = line.split(':');
            if (parts.length >= 3 && parseInt(parts[2]) === gid) return parts[0];
        }
    } catch { /* ignore */ }
    return null;
}

app.get('/api/properties', async (req, res) => {
    try {
        const virtualPath = req.query.path;
        if (!virtualPath) return res.status(400).json({ error: 'Path is required' });

        const realPath = resolveVirtualPath(virtualPath);
        if (!realPath) return res.status(400).json({ error: 'Invalid path' });

        const stats = await fs.stat(realPath);
        const isDirectory = stats.isDirectory();

        const size = isDirectory ? await getDirSize(realPath) : stats.size;

        const userName  = await resolveUserName(stats.uid);
        const groupName = await resolveGroupName(stats.gid);

        const mode   = stats.mode;
        const octal  = (mode & 0o777).toString(8).padStart(3, '0');

        res.json({
            path: virtualPath,
            name: path.basename(realPath),
            isDirectory,
            size,
            uid: stats.uid,
            gid: stats.gid,
            userName,
            groupName,
            octal,
            created: stats.birthtime,
            modified: stats.mtime,
            accessed: stats.atime,
        });
    } catch (error) {
        console.error('Error getting properties:', error);
        res.status(500).json({ error: 'Failed to get properties', details: error.message });
    }
});

// Set file permissions
app.post('/api/permissions', express.json(), async (req, res) => {
    try {
        const { path: virtualPath, octal: octalStr } = req.body;
        if (!virtualPath || !octalStr) return res.status(400).json({ error: 'path and octal are required' });

        const realPath = resolveVirtualPath(virtualPath);
        if (!realPath) return res.status(400).json({ error: 'Invalid path' });

        const octal = parseInt(octalStr, 8);
        if (isNaN(octal) || octal < 0 || octal > 0o777) {
            return res.status(400).json({ error: 'Invalid octal value (use 000-777)' });
        }

        await fs.chmod(realPath, octal);
        res.json({ success: true, message: `Permissions set to ${octalStr}`, octal: octalStr });

    } catch (error) {
        console.error('Error setting permissions:', error);
        res.status(500).json({ error: 'Failed to set permissions', details: error.message });
    }
});

// ─── Wallpaper ────────────────────────────────────────────────────────────────

function wallpaperMimeType(ext) {
    return { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png',
             '.webp': 'image/webp', '.gif': 'image/gif', '.bmp': 'image/bmp' }[ext] || 'image/jpeg';
}

// Serve current wallpaper
app.get('/api/wallpaper', async (req, res) => {
    try {
        const settings = await readSettings();
        if (!settings.wallpaperFile) return res.status(404).json({ error: 'No wallpaper set' });
        const filePath = path.join(WALLPAPER_DIR, settings.wallpaperFile);
        await fs.access(filePath);
        const ext = path.extname(settings.wallpaperFile).toLowerCase();
        res.setHeader('Content-Type', wallpaperMimeType(ext));
        res.setHeader('Cache-Control', 'no-cache');
        fsSync.createReadStream(filePath).pipe(res);
    } catch {
        res.status(404).json({ error: 'Wallpaper not found' });
    }
});

// Upload a new wallpaper (from file upload)
const wallpaperUpload = multer({ dest: '/tmp/uploads/' });
app.post('/api/wallpaper/upload', wallpaperUpload.single('wallpaper'), async (req, res) => {
    try {
        if (!req.file) return res.status(400).json({ error: 'No file provided' });
        const ext = path.extname(req.file.originalname).toLowerCase();
        if (!WALLPAPER_EXTS.has(ext)) {
            await fs.unlink(req.file.path).catch(() => {});
            return res.status(400).json({ error: 'Unsupported image format' });
        }
        await fs.mkdir(WALLPAPER_DIR, { recursive: true });
        // Remove old wallpaper files
        const current = (await readSettings()).wallpaperFile;
        if (current) await fs.unlink(path.join(WALLPAPER_DIR, current)).catch(() => {});
        const destName = `wallpaper${ext}`;
        const destPath = path.join(WALLPAPER_DIR, destName);
        await fs.copyFile(req.file.path, destPath);
        await fs.unlink(req.file.path);
        await writeSettings({ ...(await readSettings()), wallpaperFile: destName });
        res.json({ success: true, wallpaperFile: destName });
    } catch (error) {
        console.error('Wallpaper upload error:', error);
        res.status(500).json({ error: 'Failed to save wallpaper', details: error.message });
    }
});

// Set wallpaper from an existing file already on the server
app.post('/api/wallpaper/set-from-path', express.json(), async (req, res) => {
    try {
        const { path: virtualPath } = req.body;
        if (!virtualPath) return res.status(400).json({ error: 'path required' });
        const realPath = resolveVirtualPath(virtualPath);
        if (!realPath) return res.status(400).json({ error: 'Invalid path' });
        const ext = path.extname(realPath).toLowerCase();
        if (!WALLPAPER_EXTS.has(ext)) return res.status(400).json({ error: 'Unsupported image format' });
        await fs.access(realPath);
        await fs.mkdir(WALLPAPER_DIR, { recursive: true });
        // Remove old wallpaper
        const current = (await readSettings()).wallpaperFile;
        if (current) await fs.unlink(path.join(WALLPAPER_DIR, current)).catch(() => {});
        const destName = `wallpaper${ext}`;
        const destPath = path.join(WALLPAPER_DIR, destName);
        await fs.copyFile(realPath, destPath);
        await writeSettings({ ...(await readSettings()), wallpaperFile: destName });
        res.json({ success: true, wallpaperFile: destName });
    } catch (error) {
        console.error('Wallpaper set-from-path error:', error);
        res.status(500).json({ error: 'Failed to set wallpaper', details: error.message });
    }
});

// Clear wallpaper
app.post('/api/wallpaper/clear', express.json(), async (req, res) => {
    try {
        const settings = await readSettings();
        if (settings.wallpaperFile) {
            await fs.unlink(path.join(WALLPAPER_DIR, settings.wallpaperFile)).catch(() => {});
        }
        await writeSettings({ ...settings, wallpaperFile: null, wallpaperFit: 'cover' });
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: 'Failed to clear wallpaper' });
    }
});

// ─── Settings (server-side persistence) ──────────────────────────────────────

const SETTINGS_FILE = process.env.SETTINGS_FILE || '/data/settings.json';
const WALLPAPER_EXTS = new Set(['.jpg', '.jpeg', '.png', '.webp', '.gif', '.bmp']);
const WALLPAPER_DIR  = path.dirname(SETTINGS_FILE);

const DEFAULT_SETTINGS = {
    theme: 'whodash',
    pins: [
        { path: '/home',      name: 'Home',      icon: '🏠' },
        { path: '/documents', name: 'Documents', icon: '📄' },
    ],
    desktopShortcuts: [],
};

async function readSettings() {
    try {
        const raw = await fs.readFile(SETTINGS_FILE, 'utf8');
        return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
    } catch {
        return { ...DEFAULT_SETTINGS };
    }
}

async function writeSettings(data) {
    // Ensure directory exists
    await fs.mkdir(path.dirname(SETTINGS_FILE), { recursive: true });
    await fs.writeFile(SETTINGS_FILE, JSON.stringify(data, null, 2), 'utf8');
}

app.get('/api/settings', async (req, res) => {
    try {
        const settings = await readSettings();
        res.json(settings);
    } catch (error) {
        console.error('Error reading settings:', error);
        res.status(500).json({ error: 'Failed to read settings' });
    }
});

app.post('/api/settings', express.json(), async (req, res) => {
    try {
        // Merge with existing rather than blind overwrite, so partial updates work
        const current = await readSettings();
        const updated = { ...current, ...req.body };
        await writeSettings(updated);
        res.json({ success: true, settings: updated });
    } catch (error) {
        console.error('Error saving settings:', error);
        res.status(500).json({ error: 'Failed to save settings' });
    }
});

// Health check endpoint
app.get('/api/health', (req, res) => {
    res.json({ 
        status: 'ok', 
        version: '1.0.0',
        mounts: Object.keys(storageMounts).map(mount => ({
            virtual: mount,
            real: storageMounts[mount],
            exists: fsSync.existsSync(storageMounts[mount])
        }))
    });
});

// Serve frontend
app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, '../index.html'));
});

// Start server
app.listen(PORT, () => {
    console.log(`🚀 Belmont Labs Interactive Storage System`);
    console.log(`📁 Server running on port ${PORT}`);
    console.log(`\n📂 Storage Mounts:`);
    Object.entries(storageMounts).forEach(([virtualPath, realPath]) => {
        const exists = fsSync.existsSync(realPath);
        console.log(`   ${virtualPath} → ${realPath} ${exists ? '✓' : '✗ (not found)'}`);
    });
    console.log(`\n🌐 Access the application at http://localhost:${PORT}`);
});