#!/bin/bash

# Create test data directories structure
echo "Creating test data directories..."

# Base directories
mkdir -p test-data/{home,documents,downloads,storage1,storage2}

# Home directory
mkdir -p test-data/home/{Pictures,Music,Videos}
echo "Welcome to Belmont Labs Storage System" > test-data/home/README.txt

# Documents
mkdir -p test-data/documents/{Work,Personal}
echo "This is a test document" > test-data/documents/test-document.txt
echo "Project notes..." > test-data/documents/Work/project-notes.txt
echo "Personal notes..." > test-data/documents/Personal/notes.txt

# Downloads
echo "Downloaded file content" > test-data/downloads/download1.txt
echo "Another download" > test-data/downloads/download2.txt

# Storage 1
mkdir -p test-data/storage1/{Backup,Projects,Archive}
echo "Backup data" > test-data/storage1/Backup/backup-file.txt
echo "Project file" > test-data/storage1/Projects/project.txt

# Storage 2
mkdir -p test-data/storage2/{Media,Shared}
echo "Media file" > test-data/storage2/Media/media.txt
echo "Shared content" > test-data/storage2/Shared/shared.txt

echo "✓ Test data created in ./test-data/"
echo ""
echo "You can now run:"
echo "  docker-compose up --build"
echo ""
echo "Or for local development:"
echo "  npm install"
echo "  npm start"
