import * as shutterSDK from './shutter-sdk-browser.js';

// Configuration
const CONFIG = {
    proxyUrl: 'http://localhost:3001',
    wxdaiContract: '0x18c8a7ec7897177e4529065a7e7b0878358b3bff',
    recipientAddress: '0x4533D16e20A0b1EA4D3d686A26F8c2627441a445',
    priceWei: '2000000000000000', // 0.002 WXDAI
    chainId: 10200 // Chiado
};

let web3Provider = null;
let userAddress = null;
let dogs = [];

// Connect wallet
window.connectWallet = async function() {
    try {
        if (!window.ethereum) {
            alert('Please install MetaMask!');
            return;
        }

        const accounts = await window.ethereum.request({ method: 'eth_requestAccounts' });
        userAddress = accounts[0];

        // Check network
        const chainId = await window.ethereum.request({ method: 'eth_chainId' });
        if (parseInt(chainId, 16) !== CONFIG.chainId) {
            alert('Please switch to Chiado network');
            return;
        }

        document.getElementById('walletAddress').style.display = 'block';
        document.getElementById('walletAddress').textContent = `Connected: ${userAddress.substring(0, 6)}...${userAddress.substring(38)}`;
        document.querySelector('.connect-wallet-btn').style.display = 'none';

        console.log('Wallet connected:', userAddress);
    } catch (error) {
        console.error('Wallet connection failed:', error);
        alert('Failed to connect wallet: ' + error.message);
    }
};

// Load dogs data
async function loadDogs() {
    try {
        const response = await fetch('data/listings.json');
        const data = await response.json();
        dogs = data.listings;

        renderGallery();
        document.getElementById('loading').style.display = 'none';
    } catch (error) {
        console.error('Failed to load dogs:', error);
        document.getElementById('loading').textContent = 'Failed to load dogs';
    }
}

// Render gallery
function renderGallery() {
    const gallery = document.getElementById('gallery');
    gallery.innerHTML = '';

    dogs.forEach((dog, index) => {
        const card = createDogCard(dog, index);
        gallery.appendChild(card);
    });
}

// Create dog card
function createDogCard(dog, index) {
    const card = document.createElement('div');
    card.className = 'dog-card';
    card.id = `dog-${index}`;

    const isUnlocked = checkIfUnlocked(index);

    card.innerHTML = `
        <img src="images/dogs/${dog.image}" alt="${dog.name}" class="dog-image ${isUnlocked ? 'unlocked' : ''}" id="img-${index}">
        <div class="dog-info">
            <div class="dog-name">${dog.name}</div>
            <div class="dog-description">${dog.description}</div>
            <div class="dog-price">💎 ${dog.price} WXDAI</div>
            <button class="unlock-btn" onclick="unlockDog(${index})" id="btn-${index}" ${isUnlocked ? 'disabled' : ''}>
                ${isUnlocked ? '🔓 Unlocked' : '🔒 Unlock Now'}
            </button>
            <div class="status ${isUnlocked ? 'unlocked' : 'locked'}" id="status-${index}">
                ${isUnlocked ? '✅ Unlocked' : '🔒 Locked - Pay to unlock'}
            </div>
        </div>
    `;

    return card;
}

// Check if dog is unlocked (from localStorage)
function checkIfUnlocked(index) {
    const unlocked = localStorage.getItem(`dog-${index}-unlocked`);
    return unlocked === 'true';
}

// Unlock dog
window.unlockDog = async function(index) {
    if (!userAddress) {
        alert('Please connect your wallet first!');
        return;
    }

    const dog = dogs[index];
    const btn = document.getElementById(`btn-${index}`);
    const status = document.getElementById(`status-${index}`);
    const img = document.getElementById(`img-${index}`);

    try {
        btn.disabled = true;
        status.className = 'status unlocking';
        status.textContent = '⏳ Step 1: Checking registration...';

        // Check if dog has identity and encrypted data
        if (!dog.identity || !dog.eon || !dog.eonKey || !dog.encryptedImage) {
            throw new Error('Dog not registered or encrypted yet');
        }

        const identityData = {
            identity: dog.identity,
            eon: dog.eon,
            eonKey: dog.eonKey
        };

        status.textContent = '⏳ Step 2: Making WXDAI payment...';

        // Make WXDAI payment
        const txHash = await makePayment();
        console.log('Payment TX:', txHash);

        status.textContent = '⏳ Step 3: Decrypting image...';

        // Decrypt the image (API handles waiting for key - same as successful test)
        const decryptedImage = await decryptImage(dog.encryptedImage, identityData);

        // Show decrypted image
        img.src = decryptedImage;
        img.classList.add('unlocked');

        // Mark as unlocked
        localStorage.setItem(`dog-${index}-unlocked`, 'true');
        localStorage.setItem(`dog-${index}-decrypted`, decryptedImage);

        btn.textContent = '🔓 Unlocked';
        status.className = 'status unlocked';
        status.textContent = '✅ Successfully unlocked!';

    } catch (error) {
        console.error('Unlock failed:', error);
        btn.disabled = false;
        status.className = 'status locked';
        status.textContent = '❌ Failed: ' + error.message;
    }
};

// Make WXDAI payment
async function makePayment() {
    const wxdaiABI = [
        {
            "constant": false,
            "inputs": [
                {"name": "recipient", "type": "address"},
                {"name": "amount", "type": "uint256"}
            ],
            "name": "transfer",
            "outputs": [{"name": "", "type": "bool"}],
            "type": "function"
        }
    ];

    const web3 = new Web3(window.ethereum);
    const contract = new web3.eth.Contract(wxdaiABI, CONFIG.wxdaiContract);

    const txHash = await contract.methods
        .transfer(CONFIG.recipientAddress, CONFIG.priceWei)
        .send({ from: userAddress });

    return txHash.transactionHash;
}

// Decrypt image (API handles waiting for key internally - POST for large data)
async function decryptImage(encryptedData, identityData) {
    try {
        // Use POST for large encrypted image data
        const response = await fetch(`${CONFIG.proxyUrl}/api/decrypt_commitment`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                identity: identityData.identity,
                encryptedCommitment: encryptedData,
                eon: identityData.eon
            })
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));
            console.error('Decrypt API error:', errorData);
            throw new Error(`Decryption failed: ${JSON.stringify(errorData)}`);
        }

        const result = await response.json();
        let decryptedHex;

        if (typeof result === 'string') {
            decryptedHex = result;
        } else if (result.message) {
            decryptedHex = result.message;
        } else if (result.decrypted_data) {
            decryptedHex = result.decrypted_data;
        } else {
            throw new Error('Unexpected response format');
        }

        // Convert hex to data URL
        const hexStr = decryptedHex.startsWith('0x') ? decryptedHex.slice(2) : decryptedHex;
        const decryptedBytes = new Uint8Array(hexStr.match(/.{1,2}/g).map(byte => parseInt(byte, 16)));
        
        // Create blob and object URL
        const blob = new Blob([decryptedBytes], { type: 'image/png' });
        return URL.createObjectURL(blob);

    } catch (error) {
        console.error('Decryption error:', error);
        throw error;
    }
}

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    console.log('OnlyDogs app initialized');
    loadDogs();
});
