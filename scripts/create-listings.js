import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load prompts
const promptsPath = path.join(__dirname, '..', 'data', 'prompts.json');
const prompts = JSON.parse(fs.readFileSync(promptsPath, 'utf8')).prompts;

// Generate dog names from prompts
function generateDogName(prompt) {
    // Extract breed/type from prompt
    const breeds = {
        'Golden Retriever': 'Golden Buddy',
        'Corgi': 'Space Corgi',
        'Shiba Inu': 'Beach Shiba',
        'Husky': 'Ice Wolf',
        'French Bulldog': 'Sir Frenchie',
        'Border Collie': 'Highland Hunter',
        'Pug': 'King Pugsley',
        'Dalmatian': 'Chief Spots',
        'Beagle': 'Detective Bark',
        'German Shepherd': 'Officer Rex',
        'Pomeranian': 'Teacup Fluff',
        'Great Dane': 'Moon Reacher',
        'Dachshund': 'Hot Dog',
        'Samoyed': 'Cloud Nine',
        'Rottweiler': 'The Guard',
        'Australian Shepherd': 'Wave Rider',
        'Chihuahua': 'Paris Tiny',
        'Saint Bernard': 'Alpine Hero',
        'Labrador': 'Lab Genius',
        'Akita': 'Samurai Paws',
        'Boston Terrier': 'DJ Beats',
        'Bernese': 'Swiss Mountain',
        'Maltese': 'Spa Princess',
        'Boxer': 'Champion',
        'Yorkshire': 'Runway Star',
        'Pit Bull': 'Super Pup',
        'Basenji': 'Pharaoh Hound',
        'Shetland': 'Wizard Woof',
        'Bulldog': 'Road King',
        'Cocker Spaniel': 'Indie Musician'
    };
    
    for (const [breed, name] of Object.entries(breeds)) {
        if (prompt.includes(breed)) {
            return name;
        }
    }
    
    return `Dog #${id}`;
}

// Create listings
const listings = prompts.map((promptData, index) => {
    const dogNumber = index + 1;
    const imageName = `dog-${dogNumber}_00001_.png`;
    
    return {
        id: dogNumber,
        name: generateDogName(promptData.prompt),
        description: promptData.prompt,
        image: imageName,
        price: '0.002',
        encryptedImage: null  // Will be filled by encryption tool
    };
});

// Save new listings
const outputPath = path.join(__dirname, '..', 'data', 'listings.json');
const output = { listings };

fs.writeFileSync(outputPath, JSON.stringify(output, null, 2));

console.log('✅ Created listings.json with proper format');
console.log(`   Total listings: ${listings.length}`);
console.log(`   Saved to: ${outputPath}\n`);
console.log('Sample:');
console.log(JSON.stringify(listings[0], null, 2));
