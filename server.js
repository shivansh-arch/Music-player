const express = require('express');
const fs = require('fs').promises;
const path = require('path');
const cors = require('cors');

const app = express();
const port = 3000;
// Use an absolute path to the songs directory to ensure it's always found
const songsDirectory = path.join(__dirname, 'songs');

// Enable CORS for the frontend to access the API
app.use(cors());

// Serve the 'songs' directory as a static resource.
// This allows the frontend to directly request song files and cover images.
app.use('/songs', express.static(songsDirectory));

// API endpoint to get a list of all playlists with their metadata
app.get('/api/playlists', async (req, res) => {
    try {
        // Read all items in the songs directory
        const folders = (await fs.readdir(songsDirectory, { withFileTypes: true }))
            // Filter to get only subdirectories (your playlist folders)
            .filter(dirent => dirent.isDirectory())
            .map(dirent => dirent.name);

        // For each playlist folder, read its info.json and list its songs
        const playlists = await Promise.all(folders.map(async folder => {
            const infoPath = path.join(songsDirectory, folder, 'info.json');
            const coverPath = path.join('/songs', folder, 'cover.jpg');

            try {
                // Read the info.json file for the playlist title and description
                const infoContent = await fs.readFile(infoPath, 'utf-8');
                const info = JSON.parse(infoContent);
                
                // Read the list of songs in the folder
                const songFiles = (await fs.readdir(path.join(songsDirectory, folder)))
                    // Filter for .mp3 files
                    .filter(file => file.endsWith('.mp3'))
                    .map(file => ({
                        // Store the original file name and a default artist
                        name: file,
                        artist: info.artist || 'Unknown Artist'
                    }));

                // Return the complete playlist object
                return {
                    folder: folder,
                    title: info.title,
                    description: info.description,
                    cover: coverPath,
                    songs: songFiles
                };
            } catch (err) {
                // Log and skip any folders that don't have a valid info.json or cover.jpg
                console.error(`Error processing folder ${folder}:`, err);
                return null;
            }
        }));

        // Send a JSON response with the list of valid playlists
        res.json(playlists.filter(p => p !== null));
    } catch (err) {
        console.error('Failed to read songs directory:', err);
        res.status(500).send('Internal Server Error');
    }
});

app.listen(port, () => {
    console.log(`Server listening at http://localhost:${port}`);
});
