const fs = require('fs');
const path = require('path');

// List of HTML files to update (excluding login, register, and index pages)
const htmlFiles = [
    'dashboard.html',
    'goals.html',
    'objectives.html',
    'strategies.html',
    'measures.html',
    'reports.html',
    'ogsm-grid.html',
    'calendar.html'
];

// The calendar link HTML to be inserted
const calendarLink = `
                <a href="calendar.html" class="flex items-center space-x-3 px-4 py-2 rounded-lg text-gray-600 hover:bg-gray-100 transition-colors">
                    <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"></path>
                    </svg>
                    <span class="font-medium">Calendar</span>
                </a>`;

// Function to update a single file
function updateFile(filePath) {
    try {
        // Read the file
        let content = fs.readFileSync(filePath, 'utf8');
        
        // Check if the calendar link already exists
        if (content.includes('href="calendar.html"')) {
            console.log(`Calendar link already exists in ${filePath}`);
            return;
        }
        
        // Find the position to insert the calendar link (before the Settings link)
        const settingsLinkIndex = content.indexOf('<a href="#" class="flex items-center space-x-3 px-4 py-2 rounded-lg text-gray-600 hover:bg-gray-100 transition-colors">');
        
        if (settingsLinkIndex === -1) {
            console.error(`Could not find Settings link in ${filePath}`);
            return;
        }
        
        // Insert the calendar link before the Settings link
        const updatedContent = content.substring(0, settingsLinkIndex) + 
                             calendarLink + 
                             '\n                ' + // Add proper indentation
                             content.substring(settingsLinkIndex);
        
        // Write the updated content back to the file
        fs.writeFileSync(filePath, updatedContent, 'utf8');
        console.log(`Updated ${filePath} with Calendar link`);
        
    } catch (error) {
        console.error(`Error updating ${filePath}:`, error);
    }
}

// Process each HTML file
htmlFiles.forEach(file => {
    const filePath = path.join(__dirname, file);
    if (fs.existsSync(filePath)) {
        updateFile(filePath);
    } else {
        console.warn(`File not found: ${filePath}`);
    }
});

console.log('Sidebar update complete!');
