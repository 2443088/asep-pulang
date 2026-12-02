const WORLD_WIDTH = 4600;
const BOSS_ARENA_X = 3850;

let gameState = {
    hp: 100,
    maxHp: 100,
    bossHp: 100,
    maxBossHp: 100,
    score: 0,
    batuCount: 0,
    kertasCount: 0,
    sprintTimer: 0,
    started: false,
    bossActive: false,
    bossEnraged: false,
    isGameOver: false
};

// Elemen DOM HUD
const hpFill = document.getElementById('hp-fill');
const bossHpFill = document.getElementById('boss-hp-fill');
const bossHud = document.getElementById('boss-hud');
const buffIndicator = document.getElementById('buff-indicator');
const invBatuEl = document.getElementById('inv-batu');
const invKertasEl = document.getElementById('inv-kertas');
const distanceVal = document.getElementById('distance-val');
const scoreVal = document.getElementById('score-val');
const uiOverlay = document.getElementById('ui-overlay');
const overlayTitle = document.getElementById('overlay-title');
const overlayText = document.getElementById('overlay-text');
const startBtn = document.getElementById('start-btn');

class MainScene extends Phaser.Scene {
    constructor() {
        super('MainScene');
    }

    preload() {
        generateGameTextures(this);

        // Muat background gang malam
        this.load.image('bg_night', 'assets/bg.png');

        // Muat 12 aset PNG karakter dari folder assets/characters/
        const charFiles = [
            'asep_idle', 'asep_run1', 'asep_run2', 'asep_jump', 'asep_duck',
            'preman_walk1', 'preman_walk2', 'preman_punch',
            'dog_1', 'dog_2',
            'emak_idle', 'emak_throw'
        ];

        charFiles.forEach(key => {
            this.load.image(key, `assets/characters/${key}.png`);
        });
    }

    create() {
        this.resetState();
        this.physics.world.setBounds(0, 0, WORLD_WIDTH, 520);

        // 1. LATAR BELAKANG 16-BIT
        this.createRetroBackground();

        // 2. ANIMASI KARAKTER
        if (!this.anims.exists('asep_run')) {
            this.anims.create({
                key: 'asep_run',
                frames: [{ key: 'asep_run1' }, { key: 'asep_run2' }],
                frameRate: 10,
                repeat: -1
            });
        }
        if (!this.anims.exists('preman_walk')) {
            this.anims.create({
                key: 'preman_walk',
                frames: [{ key: 'preman_walk1' }, { key: 'preman_walk2' }],
                frameRate: 8,
                repeat: -1
            });
        }
        if (!this.anims.exists('dog_run')) {
            this.anims.create({
                key: 'dog_run',
                frames: [{ key: 'dog_1' }, { key: 'dog_2' }],
                frameRate: 9,
                repeat: -1
            });
        }

        // 3. LANTAI BATA & LUBANG JALAN (Permukaan atas lantai tepat di y = 402)
        this.grounds = this.physics.add.staticGroup();
        const groundSegments = [
            { x: 0, w: 720 },
            // Lubang 1 (720 - 816)
            { x: 816, w: 816 },
            // Lubang 2 (1632 - 1776)
            { x: 1776, w: 864 },
            // Lubang 3 (2640 - 2784)
            { x: 2784, w: 1850 }
        ];

        groundSegments.forEach(seg => {
            const tileCount = Math.ceil(seg.w / 48);
            for (let i = 0; i < tileCount; i++) {
                const block = this.grounds.create(seg.x + i * 48 + 24, 426, 'brick_floor');
                block.refreshBody();
            }
        });

        // Platform Melayang (Bertahap agar semua naikan bisa dicapai)
        const platformCoords = [
            { x: 460, y: 310, count: 3 },
            { x: 700, y: 265, count: 2 },
            { x: 1120, y: 310, count: 3 },
            { x: 1380, y: 245, count: 3 },
            { x: 2050, y: 310, count: 3 },
            { x: 2320, y: 245, count: 3 },
            { x: 3150, y: 310, count: 3 },
            { x: 3440, y: 245, count: 3 },
            { x: 4020, y: 295, count: 2 }
        ];

        platformCoords.forEach(p => {
            for (let i = 0; i < p.count; i++) {
                const plat = this.grounds.create(p.x + i * 48, p.y, 'platform_block');
                plat.refreshBody();
            }
        });

        // 4. RUMAH ASEP DI GARIS AKHIR
        this.createHouse(4360, 402);

        // 5. KARAKTER UTAMA: ASEP (Default menghadap KANAN)
        this.player = this.physics.add.sprite(100, 402, 'asep_idle');
        this.player.setOrigin(0.5, 1);
        this.player.setCollideWorldBounds(true);
        this.fitCharacterSize(this.player, 76, 0.50);
        this.player.invincible = false;
        this.isDucking = false;
        this.physics.add.collider(this.player, this.grounds);

        // 6. MUSUH: PREMAN BAJU HITAM (Default menghadap KIRI)
        this.premans = this.physics.add.group();
        const premanSpawns = [
            { x: 1220, min: 850, max: 1580 },
            { x: 2220, min: 1810, max: 2600 },
            { x: 3350, min: 2830, max: 3720 }
        ];

        premanSpawns.forEach(sp => {
            const preman = this.premans.create(sp.x, 402, 'preman_walk1');
            preman.setOrigin(0.5, 1);
            preman.anims.play('preman_walk');
            preman.minX = sp.min;
            preman.maxX = sp.max;
            preman.hp = 2;
            preman.patrolDir = -1;
            preman.isPunching = false;
            preman.setVelocityX(-105);
            this.fitCharacterSize(preman, 84, 0.52);
        });
        this.physics.add.collider(this.premans, this.grounds);
        // Preman tidak bisa diinjak; menyentuh Preman langsung mengurangi darah Asep
        this.physics.add.overlap(this.player, this.premans, () => {
            this.damagePlayer(25);
        }, null, this);

        // 7. MINION PENGGANGGU: ANJING GALAK (Default menghadap KIRI)
        this.dogs = this.physics.add.group();
        const dogSpawns = [
            { x: 540, min: 360, max: 660 },
            { x: 960, min: 840, max: 1100 },
            { x: 1520, min: 1360, max: 1600 },
            { x: 1920, min: 1800, max: 2080 },
            { x: 2520, min: 2350, max: 2610 },
            { x: 2980, min: 2820, max: 3180 },
            { x: 3680, min: 3500, max: 3800 }
        ];

        dogSpawns.forEach(sp => {
            const dog = this.dogs.create(sp.x, 402, 'dog_1');
            dog.setOrigin(0.5, 1);
            dog.anims.play('dog_run');
            dog.minX = sp.min;
            dog.maxX = sp.max;
            dog.setVelocityX(-145);
            this.fitCharacterSize(dog, 48, 0.72);
        });
        this.physics.add.collider(this.dogs, this.grounds);
        this.physics.add.overlap(this.player, this.dogs, this.handleDogCollision, null, this);

        // 8. ITEM KOLEKSI (MAKANAN = DARAH, MILK TEA = SPRINT, BATU, KERTAS 100)
        this.items = this.physics.add.staticGroup();
        const itemPlacements = [
            // Batu sebelum Preman 1, 2, 3
            { x: 640, y: 375, type: 'batu' },
            { x: 940, y: 375, type: 'batu' },
            { x: 1860, y: 375, type: 'batu' },
            { x: 2900, y: 375, type: 'batu' },
            // Makanan Penambah Darah
            { x: 508, y: 270, type: 'food' },
            { x: 1428, y: 205, type: 'food' },
            { x: 2368, y: 205, type: 'food' },
            { x: 3440, y: 375, type: 'food' },
            // Milk Tea Penambah Speed / Sprint
            { x: 1168, y: 270, type: 'milktea' },
            { x: 2098, y: 270, type: 'milktea' },
            { x: 3198, y: 270, type: 'milktea' },
            // Kertas Ulangan 100 sebelum ketemu Emak!
            { x: 3488, y: 205, type: 'kertas100' },
            { x: 3740, y: 375, type: 'kertas100' }
        ];

        itemPlacements.forEach(it => {
            const obj = this.items.create(it.x, it.y, it.type);
            obj.itemType = it.type;
            this.tweens.add({
                targets: obj,
                y: it.y - 7,
                duration: 650,
                yoyo: true,
                repeat: -1
            });
        });
        this.physics.add.overlap(this.player, this.items, this.collectItem, null, this);

        // 9. BOS BESAR: EMAK (Default menghadap KIRI)
        this.boss = this.physics.add.sprite(4300, 402, 'emak_idle');
        this.boss.setOrigin(0.5, 1);
        this.boss.setCollideWorldBounds(true);
        this.fitCharacterSize(this.boss, 98, 0.58);
        this.bossBaseScale = this.boss.scaleX;
        this.physics.add.collider(this.boss, this.grounds);
        this.physics.add.overlap(this.player, this.boss, () => {
            this.damagePlayer(gameState.bossEnraged ? 35 : 20);
        }, null, this);

        this.bossAttackTimer = 0;
        this.bossJumpTimer = 110;

        // 10. PROYEKTIL (BATU, KERTAS 100, SENDAL EMAK)
        this.playerBullets = this.physics.add.group({ allowGravity: false });
        this.bossBullets = this.physics.add.group({ allowGravity: false });

        // Batu / Kertas mengenai Preman
        this.physics.add.overlap(this.playerBullets, this.premans, (bullet, preman) => {
            this.spawnPixelBurst(preman.x, preman.y - 30, 0xfeca57);
            bullet.destroy();
            preman.hp -= 1;
            preman.setTint(0xff4757);
            this.time.delayedCall(120, () => { if (preman.active) preman.clearTint(); });

            if (preman.hp <= 0) {
                this.showFloatingText(preman.x, preman.y - 55, "PREMAN KABUR! +200", "#2ed573");
                preman.destroy();
                this.addScore(200);
            } else {
                this.showFloatingText(preman.x, preman.y - 55, "1X BATU LAGI!", "#feca57");
            }
        });

        // Batu / Kertas mengenai Anjing Galak
        this.physics.add.overlap(this.playerBullets, this.dogs, (bullet, dog) => {
            this.spawnPixelBurst(dog.x, dog.y - 16, 0xe67e22);
            bullet.destroy();
            dog.destroy();
            this.addScore(100);
        });

        // Proyektil mengenai Bos Emak (Batu bikin Emak ngamuk, Kertas 100 bikin Emak luluh)
        this.physics.add.overlap(this.playerBullets, this.boss, (boss, bullet) => {
            if (!gameState.bossActive) return;

            if (bullet.projType === 'batu') {
                bullet.destroy();
                this.enrageBoss();
                return;
            }

            if (bullet.projType === 'kertas100') {
                this.spawnPixelBurst(bullet.x, bullet.y, 0x2ed573);
                bullet.destroy();
                this.damageBoss(25);
            }
        });

        // Sendal Emak mengenai Asep
        this.physics.add.overlap(this.player, this.bossBullets, (player, sendal) => {
            const dmg = sendal.isEnraged ? 30 : 20;
            sendal.destroy();
            this.damagePlayer(dmg);
        });

        // 11. KAMERA & KONTROL INPUT
        this.cameras.main.setZoom(1.28);
        this.cameras.main.setBounds(0, 75, WORLD_WIDTH, 375);
        this.cameras.main.startFollow(this.player, true, 0.1, 0.1, 0, 35);

        this.cursors = this.input.keyboard.createCursorKeys();
        this.keys = this.input.keyboard.addKeys('W,A,S,D,F,ENTER,SPACE');
        this.lastShot = 0;

        if (uiOverlay && !uiOverlay.classList.contains('hidden')) {
            this.physics.pause();
        } else {
            gameState.started = true;
        }
    }

    fitCharacterSize(sprite, targetHeight, bodyWidthRatio = 0.55) {
        sprite.texture.setFilter(Phaser.Textures.FilterMode.NEAREST);

        const scale = targetHeight / sprite.height;
        sprite.setScale(scale);

        const rawW = sprite.width * bodyWidthRatio;
        const rawH = sprite.height * 0.96;
        sprite.body.setSize(rawW, rawH);
        sprite.body.setOffset((sprite.width - rawW) / 2, sprite.height - rawH);
    }

    createRetroBackground() {
        const bgTex = this.textures.get('bg_night').getSourceImage();
        const scale = 406 / bgTex.height;

        const bg = this.add.tileSprite(0, 0, WORLD_WIDTH, 406, 'bg_night');
        bg.setOrigin(0, 0);
        bg.setTileScale(scale, scale);
        bg.setScrollFactor(0.35); // Parallax lebih pelan agar tidak bikin pusing mata
        bg.setTint(0x6c7a9c);    // Meredupkan kontras & memberi nuansa biru malam

        // Lapisan kabut/atmosfer malam tipis untuk memisahkan background dari karakter & platform
        const fogOverlay = this.add.graphics();
        fogOverlay.fillStyle(0x0d1224, 0.42); // Ubah 0.42 ke 0.50 jika ingin lebih redup lagi
        fogOverlay.fillRect(0, 0, WORLD_WIDTH, 406);

        // Cairan berbahaya di dasar lubang
        const pitLiquid = this.add.graphics();
        pitLiquid.fillStyle(0xe67e22, 1);
        pitLiquid.fillRect(0, 435, WORLD_WIDTH, 15);
        pitLiquid.fillStyle(0xf1c40f, 1);
        pitLiquid.fillRect(0, 435, WORLD_WIDTH, 5);
    }

    createHouse(x, groundY) {
        // Konversi seluruh koordinat piksel Rumah Joglo dari kode CSS ke Kanvas Tekstur Phaser
        if (!this.textures.exists('rumah_joglo')) {
            const canvas = document.createElement('canvas');
            canvas.width = 216;
            canvas.height = 136;
            const ctx = canvas.getContext('2d');

            const drawPx = (px, py, color) => {
                // Geser offset dari koordinat asli CSS (mulai x=32, y=48) agar pas di kanvas rumah
                ctx.fillStyle = color;
                ctx.fillRect(px - 32, py - 48, 8, 8);
            };

            const jogloPixels = [
                // Puncak Atap Joglo (Tajug)
                [152, 48, '#4E342E'], [160, 48, '#4E342E'],
                [144, 56, '#6D4C41'], [152, 56, '#5D4037'], [160, 56, '#5D4037'], [168, 56, '#4E342E'],
                [136, 64, '#6D4C41'], [144, 64, '#5D4037'], [152, 64, '#6D4C41'], [160, 64, '#5D4037'], [168, 64, '#5D4037'], [176, 64, '#4E342E'],
                [128, 72, '#6D4C41'], [136, 72, '#5D4037'], [144, 72, '#6D4C41'], [152, 72, '#5D4037'], [160, 72, '#6D4C41'], [168, 72, '#5D4037'], [176, 72, '#5D4037'], [184, 72, '#4E342E'],

                // Atap Joglo Bagian Bawah (Melebar)
                [112, 80, '#8D6E63'], [120, 80, '#6D4C41'], [128, 80, '#5D4037'], [136, 80, '#6D4C41'], [144, 80, '#5D4037'], [152, 80, '#6D4C41'], [160, 80, '#5D4037'], [168, 80, '#6D4C41'], [176, 80, '#5D4037'], [184, 80, '#6D4C41'], [192, 80, '#5D4037'], [200, 80, '#4E342E'],
                [96, 88, '#8D6E63'], [104, 88, '#6D4C41'], [112, 88, '#5D4037'], [120, 88, '#6D4C41'], [128, 88, '#5D4037'], [136, 88, '#6D4C41'], [144, 88, '#5D4037'], [152, 88, '#6D4C41'], [160, 88, '#5D4037'], [168, 88, '#6D4C41'], [176, 88, '#5D4037'], [184, 88, '#6D4C41'], [192, 88, '#5D4037'], [200, 88, '#6D4C41'], [208, 88, '#5D4037'], [216, 88, '#4E342E'],
                [80, 96, '#8D6E63'], [88, 96, '#6D4C41'], [96, 96, '#5D4037'], [104, 96, '#6D4C41'], [112, 96, '#5D4037'], [120, 96, '#6D4C41'], [128, 96, '#5D4037'], [136, 96, '#6D4C41'], [144, 96, '#5D4037'], [152, 96, '#6D4C41'], [160, 96, '#5D4037'], [168, 96, '#6D4C41'], [176, 96, '#5D4037'], [184, 96, '#6D4C41'], [192, 96, '#5D4037'], [200, 96, '#6D4C41'], [208, 96, '#5D4037'], [216, 96, '#6D4C41'], [224, 96, '#5D4037'], [232, 96, '#4E342E'],

                // Lisplang / Balok Atas
                [88, 104, '#3E2723'], [96, 104, '#3E2723'], [104, 104, '#3E2723'], [112, 104, '#3E2723'], [120, 104, '#3E2723'], [128, 104, '#3E2723'], [136, 104, '#3E2723'], [144, 104, '#3E2723'], [152, 104, '#3E2723'], [160, 104, '#3E2723'], [168, 104, '#3E2723'], [176, 104, '#3E2723'], [184, 104, '#3E2723'], [192, 104, '#3E2723'], [200, 104, '#3E2723'], [208, 104, '#3E2723'], [216, 104, '#3E2723'], [224, 104, '#3E2723'],

                // Dinding Kayu & Tiang Pendopo
                [96, 112, '#5D4037'], [104, 112, '#D7CCC8'], [112, 112, '#D7CCC8'], [120, 112, '#D7CCC8'], [128, 112, '#5D4037'], [136, 112, '#BCAAA4'], [144, 112, '#BCAAA4'], [152, 112, '#BCAAA4'], [160, 112, '#BCAAA4'], [168, 112, '#BCAAA4'], [176, 112, '#BCAAA4'], [184, 112, '#5D4037'], [192, 112, '#D7CCC8'], [200, 112, '#D7CCC8'], [208, 112, '#D7CCC8'], [216, 112, '#5D4037'],

                // Baris Jendela & Pintu Utama (Kaca jendela dibuat kuning hangat lampu rumah malam hari)
                [96, 120, '#5D4037'], [104, 120, '#D7CCC8'], [112, 120, '#4E342E'], [120, 120, '#D7CCC8'], [128, 120, '#5D4037'], [136, 120, '#BCAAA4'], [144, 120, '#BCAAA4'], [152, 120, '#6D4C41'], [160, 120, '#6D4C41'], [168, 120, '#BCAAA4'], [176, 120, '#BCAAA4'], [184, 120, '#5D4037'], [192, 120, '#D7CCC8'], [200, 120, '#4E342E'], [208, 120, '#D7CCC8'], [216, 120, '#5D4037'],
                [96, 128, '#5D4037'], [104, 128, '#D7CCC8'], [112, 128, '#FFD54F'], [120, 128, '#D7CCC8'], [128, 128, '#5D4037'], [136, 128, '#BCAAA4'], [144, 128, '#BCAAA4'], [152, 128, '#5D4037'], [160, 128, '#5D4037'], [168, 128, '#BCAAA4'], [176, 128, '#BCAAA4'], [184, 128, '#5D4037'], [192, 128, '#D7CCC8'], [200, 128, '#FFD54F'], [208, 128, '#D7CCC8'], [216, 128, '#5D4037'],
                [96, 136, '#5D4037'], [104, 136, '#D7CCC8'], [112, 136, '#4E342E'], [120, 136, '#D7CCC8'], [128, 136, '#5D4037'], [136, 136, '#BCAAA4'], [144, 136, '#BCAAA4'], [152, 136, '#5D4037'], [160, 136, '#5D4037'], [168, 136, '#BCAAA4'], [176, 136, '#BCAAA4'], [184, 136, '#5D4037'], [192, 136, '#D7CCC8'], [200, 136, '#4E342E'], [208, 136, '#D7CCC8'], [216, 136, '#5D4037'],

                // Dinding Bawah & Pintu
                [96, 144, '#5D4037'], [104, 144, '#A1887F'], [112, 144, '#A1887F'], [120, 144, '#A1887F'], [128, 144, '#5D4037'], [136, 144, '#8D6E63'], [144, 144, '#8D6E63'], [152, 144, '#4E342E'], [160, 144, '#4E342E'], [168, 144, '#8D6E63'], [176, 144, '#8D6E63'], [184, 144, '#5D4037'], [192, 144, '#A1887F'], [200, 144, '#A1887F'], [208, 144, '#A1887F'], [216, 144, '#5D4037'],
                [96, 152, '#5D4037'], [104, 152, '#A1887F'], [112, 152, '#A1887F'], [120, 152, '#A1887F'], [128, 152, '#5D4037'], [136, 152, '#8D6E63'], [144, 152, '#8D6E63'], [152, 152, '#4E342E'], [160, 152, '#4E342E'], [168, 152, '#8D6E63'], [176, 152, '#8D6E63'], [184, 152, '#5D4037'], [192, 152, '#A1887F'], [200, 152, '#A1887F'], [208, 152, '#A1887F'], [216, 152, '#5D4037'],

                // Pondasi Batu & Tangga Pendopo
                [88, 160, '#757575'], [96, 160, '#9E9E9E'], [104, 160, '#757575'], [112, 160, '#9E9E9E'], [120, 160, '#757575'], [128, 160, '#9E9E9E'], [136, 160, '#757575'], [144, 160, '#BDBDBD'], [152, 160, '#E0E0E0'], [160, 160, '#E0E0E0'], [168, 160, '#BDBDBD'], [176, 160, '#757575'], [184, 160, '#9E9E9E'], [192, 160, '#757575'], [200, 160, '#9E9E9E'], [208, 160, '#757575'], [216, 160, '#9E9E9E'], [224, 160, '#757575'],
                [80, 168, '#616161'], [88, 168, '#757575'], [96, 168, '#616161'], [104, 168, '#757575'], [112, 168, '#616161'], [120, 168, '#757575'], [128, 168, '#616161'], [136, 168, '#9E9E9E'], [144, 168, '#BDBDBD'], [152, 168, '#BDBDBD'], [160, 168, '#BDBDBD'], [168, 168, '#BDBDBD'], [176, 168, '#9E9E9E'], [184, 168, '#616161'], [192, 168, '#757575'], [200, 168, '#616161'], [208, 168, '#757575'], [216, 168, '#616161'], [224, 168, '#757575'], [232, 168, '#616161'],

                // Pohon Pisang / Tanaman Hias Kiri
                [40, 128, '#4CAF50'], [48, 128, '#66BB6A'],
                [32, 136, '#388E3C'], [40, 136, '#4CAF50'], [48, 136, '#81C784'], [56, 136, '#4CAF50'],
                [40, 144, '#2E7D32'], [48, 144, '#4CAF50'],
                [44, 152, '#7CB342'], [44, 160, '#689F38'], [44, 168, '#558B2F']
            ];

            jogloPixels.forEach(([px, py, col]) => drawPx(px, py, col));
            this.textures.addCanvas('rumah_joglo', canvas);
        }

        // Pasang sprite Rumah Joglo tepat di atas permukaan jalan (y = 402)
        const joglo = this.add.image(x + 95, groundY, 'rumah_joglo');
        joglo.setOrigin(0.5, 1);
        joglo.setScale(1.65);

        // Tiang & Bendera Merah Putih berkibar di halaman depan Rumah Joglo
        const poleX = x - 62;
        const poleTopY = groundY - 115;
        this.add.rectangle(poleX, groundY, 5, 115, 0xECEFF1).setOrigin(0.5, 1);

        const flagRed = this.add.rectangle(poleX + 2, poleTopY + 4, 34, 11, 0xD32F2F).setOrigin(0, 0);
        const flagWhite = this.add.rectangle(poleX + 2, poleTopY + 15, 34, 11, 0xFFFFFF).setOrigin(0, 0);

        this.tweens.add({
            targets: [flagRed, flagWhite],
            scaleX: 0.88,
            y: '+=2',
            duration: 500,
            yoyo: true,
            repeat: -1
        });
    }

    resetState() {
        gameState = {
            hp: 100,
            maxHp: 100,
            bossHp: 100,
            maxBossHp: 100,
            score: 0,
            batuCount: 0,
            kertasCount: 0,
            sprintTimer: 0,
            started: false,
            bossActive: false,
            bossEnraged: false,
            isGameOver: false
        };
        bossHud.classList.add('hidden');
        buffIndicator.classList.add('hidden');
        scoreVal.innerText = 'SKOR: 0000';
        this.updateHUD();
    }

    update(time, delta) {
        if (!gameState.started || gameState.isGameOver) return;

        // Timer Buff Milk Tea (Sprint)
        if (gameState.sprintTimer > 0) {
            gameState.sprintTimer -= delta;
            buffIndicator.classList.remove('hidden');
            if (gameState.sprintTimer <= 0) {
                gameState.sprintTimer = 0;
                buffIndicator.classList.add('hidden');
            }
        }

        const isSprinting = gameState.sprintTimer > 0;
        const moveSpeed = isSprinting ? 380 : 230;
        const onGround = this.player.body.blocked.down || this.player.body.touching.down;
        const downPressed = this.cursors.down.isDown || this.keys.S.isDown;

        // LOGIKA MENUNDUK (DUCK)
        if (downPressed && onGround) {
            if (!this.isDucking) {
                const prevBottom = this.player.body.bottom;
                this.isDucking = true;
                this.player.anims.stop();
                this.player.setTexture('asep_duck');
                this.fitCharacterSize(this.player, 48, 0.55);
                this.player.body.y = prevBottom - this.player.body.height;
            }
            this.player.setVelocityX(0);
        } else {
            if (this.isDucking) {
                const prevBottom = this.player.body.bottom;
                this.isDucking = false;
                this.player.setTexture('asep_idle');
                this.fitCharacterSize(this.player, 76, 0.50);
                this.player.body.y = prevBottom - this.player.body.height;
            }

            // GERAK KIRI / KANAN (Asep default menghadap kanan)
            if (this.cursors.left.isDown || this.keys.A.isDown) {
                this.player.setVelocityX(-moveSpeed);
                this.player.setFlipX(true);
                if (onGround) this.player.anims.play('asep_run', true);
            } else if (this.cursors.right.isDown || this.keys.D.isDown) {
                this.player.setVelocityX(moveSpeed);
                this.player.setFlipX(false);
                if (onGround) this.player.anims.play('asep_run', true);
            } else {
                this.player.setVelocityX(0);
                if (onGround && this.player.anims.isPlaying) {
                    this.player.anims.stop();
                }
                if (onGround && this.player.texture.key !== 'asep_idle') {
                    this.player.setTexture('asep_idle');
                }
            }

            // LOMPAT
            if ((this.cursors.up.isDown || this.keys.W.isDown || this.keys.SPACE.isDown) && onGround) {
                this.player.setVelocityY(isSprinting ? -620 : -575);
            }

            if (!onGround) {
                this.player.anims.stop();
                if (this.player.texture.key !== 'asep_jump') {
                    this.player.setTexture('asep_jump');
                }
            }
        }

        // Efek jejak partikel saat Sprint Milk Tea
        if (isSprinting && Math.abs(this.player.body.velocity.x) > 10 && Math.random() < 0.35) {
            const trail = this.add.rectangle(this.player.x, this.player.y - 10, 5, 5, 0xfeca57);
            this.tweens.add({ targets: trail, alpha: 0, duration: 220, onComplete: () => trail.destroy() });
        }

        // TOMBOL LEMPAR ITEM (BATU / KERTAS 100)
        if ((Phaser.Input.Keyboard.JustDown(this.keys.F) || Phaser.Input.Keyboard.JustDown(this.keys.ENTER)) && time > this.lastShot + 320) {
            this.throwEquippedItem();
            this.lastShot = time;
        }

        // AI PREMAN BAJU HITAM (Default PNG menghadap KIRI -> setFlipX(true) saat ke kanan)
        this.premans.getChildren().forEach(p => {
            const dx = this.player.x - p.x;
            const dy = Math.abs(this.player.y - p.y);
            const dist = Math.abs(dx);
            const canSeeAsep = dist < 340 && dy < 140;

            if (canSeeAsep) {
                const dir = dx > 0 ? 1 : -1;
                p.setFlipX(dir > 0);

                if (dist < 62 && dy < 60) {
                    p.setVelocityX(0);
                    if (!p.isPunching) {
                        p.isPunching = true;
                        p.anims.stop();
                        p.setTexture('preman_punch');
                        this.time.delayedCall(350, () => {
                            if (p.active) p.isPunching = false;
                        });
                    }
                } else if (!p.isPunching) {
                    p.anims.play('preman_walk', true);
                    if ((dir < 0 && p.x > p.minX) || (dir > 0 && p.x < p.maxX)) {
                        p.setVelocityX(dir * 185);
                    } else {
                        p.setVelocityX(0);
                    }
                }
            } else {
                p.isPunching = false;
                p.anims.play('preman_walk', true);
                if (p.x <= p.minX) {
                    p.patrolDir = 1;
                } else if (p.x >= p.maxX) {
                    p.patrolDir = -1;
                }
                p.setVelocityX(p.patrolDir * 105);
                p.setFlipX(p.patrolDir > 0);
            }
        });

        // PATROLI & KEJAR ANJING GALAK (Default PNG menghadap KIRI)
        this.dogs.getChildren().forEach(dog => {
            const dist = Math.abs(this.player.x - dog.x);
            const chaseSpeed = dist < 210 ? 200 : 135;
            if (dog.x <= dog.minX) {
                dog.setVelocityX(chaseSpeed);
                dog.setFlipX(true);
            } else if (dog.x >= dog.maxX) {
                dog.setVelocityX(-chaseSpeed);
                dog.setFlipX(false);
            } else {
                dog.setVelocityX(dog.body.velocity.x > 0 ? chaseSpeed : -chaseSpeed);
            }
        });

        // JATUH KE LUBANG
        if (this.player.y > 465) {
            this.endGame(false, "KECEBUR LUBANG JALAN!", "Asep terperosok ke jalan berlubang sebelum sampai rumah!");
            return;
        }

        // TRIGGER ARENA BOS EMAK
        if (this.player.x >= BOSS_ARENA_X && !gameState.bossActive) {
            gameState.bossActive = true;
            bossHud.classList.remove('hidden');
            this.cameras.main.stopFollow();
            this.cameras.main.pan(BOSS_ARENA_X + 290, 265, 400);
            this.physics.world.setBounds(BOSS_ARENA_X - 40, 0, 720, 520);
        }

        // POLA SERANGAN BOS EMAK (Default PNG menghadap KIRI)
        if (gameState.bossActive && this.boss.active) {
            this.boss.setFlipX(this.player.x > this.boss.x);

            if (gameState.bossEnraged) {
                const dirToPlayer = this.player.x < this.boss.x ? -1 : 1;
                if (Math.abs(this.player.x - this.boss.x) > 130) {
                    this.boss.setVelocityX(dirToPlayer * 110);
                } else {
                    this.boss.setVelocityX(0);
                }
            }

            this.bossJumpTimer--;
            if (this.bossJumpTimer <= 0 && (this.boss.body.blocked.down || this.boss.body.touching.down)) {
                this.boss.setVelocityY(gameState.bossEnraged ? -520 : -450);
                this.bossJumpTimer = gameState.bossEnraged ? Phaser.Math.Between(65, 100) : Phaser.Math.Between(95, 150);
            }

            this.bossAttackTimer--;
            if (this.bossAttackTimer <= 0) {
                this.throwSendal();
                if (gameState.bossEnraged) {
                    this.bossAttackTimer = 42;
                } else {
                    this.bossAttackTimer = gameState.bossHp < 50 ? 68 : 95;
                }
            }
        }

        this.bossBullets.getChildren().forEach(s => {
            s.angle += gameState.bossEnraged ? 22 : 14;
            if (s.x < BOSS_ARENA_X - 150 || s.x > WORLD_WIDTH) s.destroy();
        });

        this.playerBullets.getChildren().forEach(b => {
            if (Math.abs(b.x - this.player.x) > 850) b.destroy();
        });

        this.updateHUD();
    }

    throwEquippedItem() {
        const dir = this.player.flipX ? -1 : 1;
        const spawnY = this.isDucking ? this.player.y - 24 : this.player.y - 42;

        if (gameState.bossActive) {
            if (gameState.kertasCount > 0) {
                gameState.kertasCount--;
                const proj = this.playerBullets.create(this.player.x + dir * 22, spawnY, 'kertas100');
                proj.projType = 'kertas100';
                proj.setVelocityX(dir * 500);
                this.updateHUD();
            } else if (gameState.batuCount > 0) {
                gameState.batuCount--;
                const proj = this.playerBullets.create(this.player.x + dir * 22, spawnY, 'batu');
                proj.projType = 'batu';
                proj.setVelocityX(dir * 520);
                this.updateHUD();
            } else {
                this.showFloatingText(this.player.x, this.player.y - 60, "AMBIL KERTAS 100 DULU!", "#ff6b6b");
            }
            return;
        }

        if (gameState.batuCount > 0) {
            gameState.batuCount--;
            const proj = this.playerBullets.create(this.player.x + dir * 22, spawnY, 'batu');
            proj.projType = 'batu';
            proj.setVelocityX(dir * 520);
            this.updateHUD();
        } else if (gameState.kertasCount > 0) {
            gameState.kertasCount--;
            const proj = this.playerBullets.create(this.player.x + dir * 22, spawnY, 'kertas100');
            proj.projType = 'kertas100';
            proj.setVelocityX(dir * 500);
            this.updateHUD();
        } else {
            this.showFloatingText(this.player.x, this.player.y - 60, "AMBIL BATU DULU!", "#feca57");
        }
    }

    enrageBoss() {
        this.cameras.main.shake(220, 0.015);
        this.spawnPixelBurst(this.boss.x, this.boss.y - 35, 0xff4757);
        this.boss.setTint(0xff4757);

        gameState.bossHp = Math.min(gameState.maxBossHp, gameState.bossHp + 25);
        this.updateHUD();

        if (!gameState.bossEnraged) {
            gameState.bossEnraged = true;
            this.boss.setScale(this.bossBaseScale * 1.15);
            const bossLabel = document.querySelector('.boss-name');
            if (bossLabel) bossLabel.innerText = "EMAK (MURKA!)";
            this.showFloatingText(this.boss.x, this.boss.y - 80, "BERANI LEMPAR BATU?! EMAK NGAMUK!", "#ff4757");
        } else {
            this.showFloatingText(this.boss.x, this.boss.y - 80, "EMAK MAKIN KUAT! +25 HP", "#ff4757");
        }
    }

    throwSendal() {
        const dir = this.player.x < this.boss.x ? -1 : 1;

        // Ganti pose Emak ke emak_throw sesaat saat melempar sendal
        this.boss.setTexture('emak_throw');
        this.time.delayedCall(280, () => {
            if (this.boss && this.boss.active) {
                this.boss.setTexture('emak_idle');
            }
        });

        const sendal = this.bossBullets.create(this.boss.x + dir * 25, this.boss.y - 42, 'sendal');
        sendal.isEnraged = gameState.bossEnraged;

        if (gameState.bossEnraged) {
            sendal.setTint(0xff4757);
            sendal.setScale(1.25);
            sendal.setVelocityX(dir * Phaser.Math.Between(390, 490));
        } else {
            sendal.setVelocityX(dir * Phaser.Math.Between(290, 390));
        }
        sendal.setVelocityY(Phaser.Math.Between(-35, 30));
    }

    handleDogCollision(player, dog) {
        if (player.body.velocity.y > 0 && player.y < dog.y - 12) {
            this.spawnPixelBurst(dog.x, dog.y - 16, 0xfeca57);
            dog.destroy();
            player.setVelocityY(-400);
            this.addScore(150);
        } else {
            this.damagePlayer(20);
        }
    }

    collectItem(player, item) {
        const type = item.itemType;
        this.spawnPixelBurst(item.x, item.y, 0x2ed573);
        item.destroy();

        if (type === 'food') {
            gameState.hp = Math.min(gameState.maxHp, gameState.hp + 35);
            this.addScore(50);
            this.showFloatingText(player.x, player.y - 55, "+35 DARAH!", "#2ed573");
        } else if (type === 'milktea') {
            gameState.sprintTimer = 6000;
            this.addScore(80);
            this.showFloatingText(player.x, player.y - 55, "MILK TEA SPRINT!", "#feca57");
        } else if (type === 'batu') {
            gameState.batuCount += 3;
            this.addScore(30);
            this.showFloatingText(player.x, player.y - 55, "+3 BATU LEMPAR", "#dfe6e9");
        } else if (type === 'kertas100') {
            gameState.kertasCount += 3;
            this.addScore(100);
            this.showFloatingText(player.x, player.y - 55, "+3 KERTAS NILAI 100!", "#7bed9f");
        }
        this.updateHUD();
    }

    damagePlayer(amount) {
        if (this.player.invincible || gameState.isGameOver) return;

        gameState.hp = Math.max(0, gameState.hp - amount);
        this.player.invincible = true;
        this.player.setVelocityY(-260);
        this.cameras.main.shake(150, 0.012);
        this.updateHUD();

        this.tweens.add({
            targets: this.player,
            alpha: 0.25,
            duration: 90,
            yoyo: true,
            repeat: 6,
            onComplete: () => {
                this.player.alpha = 1;
                this.player.invincible = false;
            }
        });

        if (gameState.hp <= 0) {
            this.endGame(false, "TENAGA ASEP HABIS!", "Asep tumbang di jalan! Preman hanya bisa dilawan dengan Batu, dan Emak hanya luluh dengan Kertas 100.");
        }
    }

    damageBoss(amount) {
        gameState.bossHp = Math.max(0, gameState.bossHp - amount);
        this.addScore(250);
        this.cameras.main.shake(100, 0.008);

        if (gameState.bossEnraged) {
            gameState.bossEnraged = false;
            this.boss.setScale(this.bossBaseScale);
            this.boss.setVelocityX(0);
            const bossLabel = document.querySelector('.boss-name');
            if (bossLabel) bossLabel.innerText = "EMAK (BOS)";
        }

        this.boss.setTint(0x2ed573);
        this.time.delayedCall(120, () => {
            if (this.boss.active) this.boss.clearTint();
        });

        this.updateHUD();

        if (gameState.bossHp <= 0) {
            this.spawnPixelBurst(this.boss.x, this.boss.y - 35, 0xff6b81);
            this.boss.destroy();
            this.bossBullets.clear(true, true);
            this.endGame(
                true,
                "EMAK TERHARU & LULUH!",
                `Melihat kertas nilai ulangan Asep <b>100</b>, talenan & sendal Emak langsung ditaruh! Asep disambut masuk rumah. 🎉<br><br>SKOR AKHIR: <b>${gameState.score}</b>`
            );
        }
    }

    showFloatingText(x, y, msg, color) {
        const txt = this.add.text(x, y, msg, {
            fontFamily: '"Press Start 2P", monospace',
            fontSize: '9px',
            color: color,
            stroke: '#000',
            strokeThickness: 3
        }).setOrigin(0.5);

        this.tweens.add({
            targets: txt,
            y: y - 28,
            alpha: 0,
            duration: 950,
            onComplete: () => txt.destroy()
        });
    }

    spawnPixelBurst(x, y, color) {
        for (let i = 0; i < 8; i++) {
            const p = this.add.rectangle(x, y, 6, 6, color);
            this.tweens.add({
                targets: p,
                x: x + Phaser.Math.Between(-45, 45),
                y: y + Phaser.Math.Between(-45, 45),
                alpha: 0,
                duration: 350,
                onComplete: () => p.destroy()
            });
        }
    }

    addScore(pts) {
        gameState.score += pts;
        scoreVal.innerText = 'SKOR: ' + String(gameState.score).padStart(4, '0');
    }

    updateHUD() {
        const hpPct = (gameState.hp / gameState.maxHp) * 100;
        hpFill.style.width = hpPct + '%';
        hpFill.style.background = hpPct > 40 ? '#2ed573' : '#ff4757';

        const bossPct = (gameState.bossHp / gameState.maxBossHp) * 100;
        bossHpFill.style.width = bossPct + '%';

        invBatuEl.innerText = `🪨 BATU: ${gameState.batuCount}`;
        invBatuEl.classList.toggle('active', gameState.batuCount > 0);

        invKertasEl.innerText = `💯 NILAI 100: ${gameState.kertasCount}`;
        invKertasEl.classList.toggle('active', gameState.kertasCount > 0);

        const playerX = this.player ? this.player.x : 0;
        const distPct = Math.min(100, Math.max(0, Math.round((playerX / BOSS_ARENA_X) * 100)));
        distanceVal.innerText = distPct >= 100 ? "DEPAN RUMAH" : (100 - distPct) + "%";
    }

    endGame(isWin, title, message) {
        gameState.isGameOver = true;
        this.physics.pause();
        overlayTitle.innerText = title;
        overlayTitle.style.color = isWin ? '#2ed573' : '#ff4757';
        overlayText.innerHTML = message;
        startBtn.innerText = "MAIN LAGI";
        uiOverlay.classList.remove('hidden');
    }
}

// INISIALISASI PHASER
const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 450,
    parent: 'game-canvas',
    pixelArt: true,
    physics: {
        default: 'arcade',
        arcade: {
            gravity: { y: 1200 },
            debug: false
        }
    },
    scene: MainScene
};

const game = new Phaser.Game(config);

startBtn.addEventListener('click', () => {
    uiOverlay.classList.add('hidden');
    const scene = game.scene.getScene('MainScene');
    if (gameState.isGameOver) {
        const bossLabel = document.querySelector('.boss-name');
        if (bossLabel) bossLabel.innerText = "EMAK (BOS)";
        scene.scene.restart();
    } else {
        gameState.started = true;
        scene.physics.resume();
    }
});