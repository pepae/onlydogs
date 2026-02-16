import sharp from 'sharp';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function convertFirstDog() {
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('🖼️  CONVERTING FIRST DOG IMAGE');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

    const inputPath = path.join(__dirname, '..', 'images', 'dogs', 'dog-1_00001_.png');
    const outputPath = path.join(__dirname, '..', 'images', 'dogs', 'dog-1_00001_.jpg');

    try {
        console.log('📝 Input:', inputPath);
        console.log('📝 Output:', outputPath);
        console.log('📝 Target: 500x500 JPG with compression\n');

        await sharp(inputPath)
            .resize(500, 500, {
                fit: 'cover',
                position: 'center'
            })
            .jpeg({
                quality: 60,
                progressive: true
            })
            .toFile(outputPath);

        console.log('✅ Conversion complete!');
        console.log('📊 Image resized to 500x500');
        console.log('📊 Format: JPG (quality: 60)');
        console.log('\n🔄 Now update listings.json to use dog-1_00001_.jpg');
        console.log('   Then re-encrypt the first dog\n');

    } catch (error) {
        console.error('❌ Conversion failed:', error.message);
        process.exit(1);
    }
}

convertFirstDog();
