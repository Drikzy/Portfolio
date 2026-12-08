// ===== constants.pde =====
const TILE_SIZE = 40;
const GRAVITY = 0.7;
const JUMP_FORCE = -14.0;
const PLANT_MARGE_X = 8.0;
const PLANT_MARGE_Y = 12.0;
let score = 0;
let modeCourant = "Menu"; // "Menu", "Game" ou "Win"

let game;
let musique;
let img = {};         // toutes les images du jeu
let niveauxTxt = [];  // le texte des 5 fichiers de niveau

// ===== MarioBros.pde =====
// preload() charge les fichiers avant setup() (le navigateur les charge de façon asynchrone)
function preload() {
  const fichiers = {
    fond: "fond.jpg", fondStart: "fond_start.jpg", win: "win.png",
    marioIdle: "mario_idle.png", marioJump: "mario_air.png", champignon: "mushroom.png",
    superIdle: "gmario_idle.png", superJump: "gmario_1.png",
    ground: "ground.jpeg", brick: "brick.jpeg", qBlock: "question_block.jpeg",
    pipe: "pipe.png", pipeBody: "pipe_body.png", goomba: "goomba.png",
    plant: "plant.png", flag: "drapeau_mario.png"
  };
  for (let nom in fichiers) img[nom] = loadImage("data/" + fichiers[nom]);

  img.marioWalk = [];
  img.superWalk = [];
  for (let i = 1; i <= 3; i++) {
    img.marioWalk.push(loadImage("data/mario_" + i + ".png"));
    img.superWalk.push(loadImage("data/gmario_" + i + ".png"));
  }
  for (let i = 1; i <= 5; i++) {
    niveauxTxt.push(loadStrings("levels/mario_" + i + ".txt"));
  }
}

function setup() {
  createCanvas(800, 600);
  game = new Game();
  musique = new Audio("data/musique.wav");
  musique.loop = true;
}

function draw() {
  if (modeCourant === "Menu") {
    game.drawMenu();
  } else if (modeCourant === "Game") {
    game.update();
    game.drawIt();
    game.handleMouse();
  } else if (modeCourant === "Win") {
    background(114, 172, 243);
    imageMode(CENTER);
    image(img.win, width / 2, height / 2, img.win.width / 2, img.win.height / 2);
    imageMode(CORNER);
    textAlign(CENTER, CENTER);
    fill(255);
    textSize(32);
    text("Score Final: " + score, width / 2, height / 2 + img.win.height / 4 + 40);
    textAlign(LEFT, BASELINE);
  }
}

function keyPressed() {
  game.handleKeyPressed();
  return false; // empêche la page de défiler avec les flèches et l'espace
}

function keyReleased() {
  game.handleKeyReleased();
}

function mousePressed() {
  // les navigateurs bloquent le son tant que l'utilisateur n'a pas cliqué
  if (musique.paused) musique.play().catch(() => {});

  if (modeCourant === "Menu") {
    if (game._btnPLay.Presse()) {
      game = new Game();
      modeCourant = "Game";
    }
    if (game._btnNiveaux.Presse()) {
      game.afficherNiveaux = !game.afficherNiveaux;
    }
    if (game.afficherNiveaux) {
      for (let i = 0; i < 5; i++) {
        if (game._btnLevels[i].Presse()) {
          game.chargerNiveau(i + 1);
          modeCourant = "Game";
        }
      }
    }
  }
}

// Une case du niveau est un mur si elle n'est pas vide (utilisée par Mario, Goomba et Item)
function estMur(level, i, j) {
  if (i < 0 || i >= level._nbTilesY || j < 0 || j >= level._nbTilesX) return false;
  return level._cells[i][j] !== "EMPTY";
}

// ===== menu.pde =====
class Menu {
  constructor(x, y, w, h) {
    this._x = x;
    this._y = y;
    this._width = w;
    this._height = h;
  }

  Presse() {
    return mouseIsPressed &&
      mouseX >= this._x && mouseX <= this._x + this._width &&
      mouseY >= this._y && mouseY <= this._y + this._height;
  }

  drawIt(texte, taillePolice, couleur) {
    noStroke();
    fill(couleur);
    rect(this._x, this._y, this._width, this._height);
    fill(255);
    textAlign(CENTER, CENTER);
    textFont("Arial");
    textSize(taillePolice);
    text(texte, this._x, this._y, this._width, this._height);
  }
}

// ===== level.pde =====
class Level {
  constructor(lignes, nbX, nbY) {
    this._nbTilesX = nbX;
    this._nbTilesY = nbY;
    this.pos_mario_start = null;
    this.pos_flag = null;
    this.pos_goombas_start = [];
    this.pos_plants_start = [];

    // grille remplie de cases vides
    this._cells = [];
    for (let i = 0; i < nbY; i++) {
      this._cells.push(new Array(nbX).fill("EMPTY"));
    }

    for (let i = 0; i < lignes.length && i < nbY; i++) {
      for (let j = 0; j < lignes[i].length && j < nbX; j++) {
        let x = j * TILE_SIZE;
        let y = i * TILE_SIZE;
        switch (lignes[i].charAt(j)) {
          case "X": this._cells[i][j] = "GROUND"; break;
          case "B": this._cells[i][j] = "BRICK"; break;
          case "?": this._cells[i][j] = "QUESTION_BLOCK"; break;
          case "P": this._cells[i][j] = "PIPE"; break;
          case "A": this._cells[i][j] = "PIPEBODY"; break;
          case "F": this.pos_flag = { x: x, y: y }; break;
          case "T": this.pos_plants_start.push({ x: x, y: y + TILE_SIZE }); break;
          case "G": this.pos_goombas_start.push({ x: x, y: y }); break;
          case "M": this.pos_mario_start = { x: x, y: y }; break;
        }
      }
    }
  }

  setCell(i, j, type) {
    if (i >= 0 && i < this._nbTilesY && j >= 0 && j < this._nbTilesX) {
      this._cells[i][j] = type;
    }
  }

  drawIt() {
    for (let i = 0; i < this._nbTilesY; i++) {
      for (let j = 0; j < this._nbTilesX; j++) {
        let x = j * TILE_SIZE;
        let y = i * TILE_SIZE;
        switch (this._cells[i][j]) {
          case "GROUND": image(img.ground, x, y, TILE_SIZE, TILE_SIZE); break;
          case "BRICK": image(img.brick, x, y, TILE_SIZE, TILE_SIZE); break;
          case "QUESTION_BLOCK": image(img.qBlock, x, y, TILE_SIZE, TILE_SIZE); break;
          case "PIPE": image(img.pipe, x, y, 60, TILE_SIZE); break;
          case "PIPEBODY": image(img.pipeBody, x, y, 60, TILE_SIZE); break;
          case "USED_BLOCK":
            noStroke();
            fill(120, 70, 30);
            rect(x, y, TILE_SIZE, TILE_SIZE);
            break;
        }
      }
    }
    if (this.pos_flag) {
      let solY = this.pos_flag.y + TILE_SIZE;
      image(img.flag, this.pos_flag.x - 20, solY - 400, 80, 400);
    }
  }
}

// ===== mario.pde =====
class Mario {
  constructor(startPos, idle, walk, jump) {
    this._posX = startPos.x;
    this._posY = startPos.y;
    this._vx = 0;
    this._vy = 0;
    this._speed = 7;
    this._isGrounded = false;
    this._facingRight = true;
    this._isSuper = false;
    this._invincibilite = 0;

    this._idleSprite = idle;
    this._walkSprites = walk;
    this._jumpSprite = jump;
    this._currentSprite = idle;

    this._frameIndex = 0;
    this._animTimer = 0;
    this._animSpeed = 4;
  }

  update(level, game) {
    if (this._invincibilite > 0) this._invincibilite--;
    this._posX += this._vx;
    this.checkHorizontalCollisions(level);
    this._vy += GRAVITY;
    this._posY += this._vy;
    this.checkVerticalCollisions(level, game);

    // chute dans le vide : retour au départ
    if (this._posY > height) {
      this._posX = level.pos_mario_start.x;
      this._posY = level.pos_mario_start.y;
      this._vy = 0;
      score = 0;
    }
  }

  checkHorizontalCollisions(level) {
    if (this._posX < 0) this._posX = 0;
    let limit = level._nbTilesX * TILE_SIZE - TILE_SIZE;
    if (this._posX > limit) this._posX = limit;

    let i_haut = int(this._posY / TILE_SIZE);
    let i_bas = int((this._posY + TILE_SIZE - 0.1) / TILE_SIZE);

    if (this._vx > 0) { // vers la droite
      let j = int((this._posX + TILE_SIZE) / TILE_SIZE);
      if (estMur(level, i_haut, j) || estMur(level, i_bas, j)) {
        this._posX = j * TILE_SIZE - TILE_SIZE;
      }
    } else if (this._vx < 0) { // vers la gauche
      let j = int(this._posX / TILE_SIZE);
      if (estMur(level, i_haut, j) || estMur(level, i_bas, j)) {
        this._posX = (j + 1) * TILE_SIZE;
      }
    }
  }

  checkVerticalCollisions(level, game) {
    let j_gauche = int(this._posX / TILE_SIZE);
    let j_droite = int((this._posX + TILE_SIZE - 0.1) / TILE_SIZE);

    if (this._vy > 0) { // on tombe
      let i_bas = int((this._posY + TILE_SIZE) / TILE_SIZE);
      if (estMur(level, i_bas, j_gauche) || estMur(level, i_bas, j_droite)) {
        this._posY = i_bas * TILE_SIZE - TILE_SIZE;
        this._vy = 0;
        this._isGrounded = true;
      } else {
        this._isGrounded = false;
      }
    } else if (this._vy < 0) { // on monte : on tape un bloc avec la tête
      let i_haut = int(this._posY / TILE_SIZE);
      if (estMur(level, i_haut, j_gauche) || estMur(level, i_haut, j_droite)) {
        this._posY = (i_haut + 1) * TILE_SIZE;
        this._vy = 0;

        // on regarde si c'est un bloc "?" (à gauche d'abord, puis à droite)
        for (let j of [j_gauche, j_droite]) {
          if (level._cells[i_haut][j] === "QUESTION_BLOCK") {
            level.setCell(i_haut, j, "USED_BLOCK");
            game.spawnItem(j * TILE_SIZE, i_haut * TILE_SIZE);
            score += 50;
            break;
          }
        }
      }
    }
  }

  jump() {
    if (this._isGrounded) {
      this._vy = JUMP_FORCE;
      this._isGrounded = false;
    }
  }

  setMove(dirX) {
    this._vx = dirX * this._speed;
    if (dirX !== 0) this._facingRight = (dirX > 0);
  }

  drawIt() {
    this.gererAnimation();
    let h = this._isSuper ? 50 : 40;
    let decalage = this._isSuper ? -10 : 0;
    push();
    if (this._facingRight) {
      image(this._currentSprite, this._posX, this._posY + decalage, 30, h);
    } else {
      translate(this._posX + 30, this._posY);
      scale(-1, 1); // miroir pour regarder à gauche
      image(this._currentSprite, 0, decalage, 30, h);
    }
    pop();
  }

  gererAnimation() {
    if (!this._isGrounded) {
      this._currentSprite = this._jumpSprite;
    } else if (this._vx === 0) {
      this._currentSprite = this._idleSprite;
      this._frameIndex = 0;
    } else {
      this._animTimer++;
      if (this._animTimer >= this._animSpeed) {
        this._animTimer = 0;
        this._frameIndex = (this._frameIndex + 1) % this._walkSprites.length;
      }
      this._currentSprite = this._walkSprites[this._frameIndex];
    }
  }

  devenirSuper(idle, walk, jump) {
    if (!this._isSuper) {
      this._isSuper = true;
      this._idleSprite = idle;
      this._walkSprites = walk;
      this._jumpSprite = jump;
      this._currentSprite = idle;
    }
  }

  devenirPetit(idle, walk, jump) {
    if (this._isSuper) {
      this._isSuper = false;
      this._idleSprite = idle;
      this._walkSprites = walk;
      this._jumpSprite = jump;
      this._currentSprite = idle;
      this._invincibilite = 120;
    }
  }
}

// ===== goomba.pde et Item.pde =====
// Le Goomba et le champignon se déplacent exactement pareil : ils partagent cette classe.
class Entite {
  constructor(x, y, vx, image) {
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = 0;
    this.img = image;
    this.active = true;
  }

  update(level) {
    if (!this.active) return;
    this.x += this.vx;
    this.checkHorizontalCollisions(level);
    this.vy += GRAVITY;
    this.y += this.vy;
    this.checkVerticalCollisions(level);
    if (this.y > height) this.active = false;
  }

  checkHorizontalCollisions(level) {
    if (this.x < 0) { this.x = 0; this.vx *= -1; }
    let limit = level._nbTilesX * TILE_SIZE - TILE_SIZE;
    if (this.x > limit) { this.x = limit; this.vx *= -1; }

    let i_haut = int(this.y / TILE_SIZE);
    let i_bas = int((this.y + TILE_SIZE - 0.1) / TILE_SIZE);

    if (this.vx > 0) {
      let j_droite = int((this.x + TILE_SIZE) / TILE_SIZE);
      if (estMur(level, i_haut, j_droite) || estMur(level, i_bas, j_droite)) {
        this.x = j_droite * TILE_SIZE - TILE_SIZE;
        this.vx *= -1;
      }
    } else if (this.vx < 0) {
      let j_gauche = int(this.x / TILE_SIZE);
      if (estMur(level, i_haut, j_gauche) || estMur(level, i_bas, j_gauche)) {
        this.x = (j_gauche + 1) * TILE_SIZE;
        this.vx *= -1;
      }
    }
  }

  checkVerticalCollisions(level) {
    let j_gauche = int(this.x / TILE_SIZE);
    let j_droite = int((this.x + TILE_SIZE - 0.1) / TILE_SIZE);
    if (this.vy > 0) {
      let i_bas = int((this.y + TILE_SIZE) / TILE_SIZE);
      if (estMur(level, i_bas, j_gauche) || estMur(level, i_bas, j_droite)) {
        this.y = i_bas * TILE_SIZE - TILE_SIZE;
        this.vy = 0;
      }
    }
  }

  drawIt() {
    if (this.active) image(this.img, this.x, this.y, TILE_SIZE, TILE_SIZE);
  }
}

class Goomba extends Entite {
  constructor(x, y) { super(x, y, -2, img.goomba); }
}

class Item extends Entite {
  constructor(x, y) { super(x, y - TILE_SIZE, 2, img.champignon); }
}

// ===== plant.pde =====
class Plant {
  constructor(startX, startY) {
    this.x = startX + 10;
    this.startY = startY;
    this.y = startY;
    this.angle = 0;
    this.active = true;
  }

  update() {
    if (!this.active) return;
    this.angle += 0.02;
    this.y = this.startY + min(0.0, -sin(this.angle) * TILE_SIZE);
  }

  drawIt() {
    if (this.active) image(img.plant, this.x, this.y, TILE_SIZE, TILE_SIZE);
  }
}

// ===== game.pde =====
class Game {
  constructor() {
    this._level = null;
    this._mario = null;
    this.cameraX = 0;
    this._pause = false;
    this._items = [];
    this._goombas = [];
    this._plants = [];
    this.niveauChoisi = 1;
    this.afficherNiveaux = false;

    let cx = width / 2 - 100;
    this._btnReprendre = new Menu(cx, height / 2 - 60, 200, 40);
    this._btnQuitterPause = new Menu(cx, height / 2 - 10, 200, 40);
    this._btnPLay = new Menu(50, 300, 200, 60);
    this._btnNiveaux = new Menu(50, 390, 200, 60);
    this._btnLevels = [];
    for (let i = 0; i < 5; i++) {
      this._btnLevels.push(new Menu(320, 120 + i * 80, 180, 50));
    }
    this.chargerNiveau(this.niveauChoisi);
  }

  spawnItem(x, y) {
    this._items.push(new Item(x, y));
  }

  chargerNiveau(numero) {
    this.niveauChoisi = numero;
    this._items = [];
    this._goombas = [];
    this._plants = [];
    this._level = new Level(niveauxTxt[numero - 1], 86, 15);
    this._mario = new Mario(this._level.pos_mario_start, img.marioIdle, img.marioWalk, img.marioJump);
    for (let p of this._level.pos_goombas_start) this._goombas.push(new Goomba(p.x, p.y));
    for (let p of this._level.pos_plants_start) this._plants.push(new Plant(p.x, p.y));
  }

  // Mario est touché par un ennemi : il rétrécit, ou recommence s'il est déjà petit
  blesserMario() {
    let m = this._mario;
    if (m._invincibilite > 0) return;
    if (m._isSuper) {
      m.devenirPetit(img.marioIdle, img.marioWalk, img.marioJump);
      score -= 100;
    } else {
      m._posX = this._level.pos_mario_start.x;
      m._posY = this._level.pos_mario_start.y;
      score = 0;
    }
  }

  // collision entre Mario et une case de 40x40 en (x, y)
  toucheMario(x, y) {
    let m = this._mario;
    return m._posX < x + TILE_SIZE && m._posX + TILE_SIZE > x &&
           m._posY < y + TILE_SIZE && m._posY + TILE_SIZE > y;
  }

  update() {
    if (this._pause) return;
    let m = this._mario;
    m.update(this._level, this);

    for (let it of this._items) {
      it.update(this._level);
      if (it.active && this.toucheMario(it.x, it.y)) {
        it.active = false;
        score += 100;
        m.devenirSuper(img.superIdle, img.superWalk, img.superJump);
      }
    }

    for (let p of this._plants) {
      p.update();
      if (p.y > p.startY - 15) continue; // la plante est cachée dans le tuyau
      let toucheX = m._posX < p.x + TILE_SIZE - PLANT_MARGE_X && m._posX + TILE_SIZE > p.x + PLANT_MARGE_X;
      let toucheY = m._posY < p.y + TILE_SIZE && m._posY + TILE_SIZE > p.y + PLANT_MARGE_Y;
      if (toucheX && toucheY && p.active) this.blesserMario();
    }

    for (let g of this._goombas) {
      g.update(this._level);
      if (g.active && this.toucheMario(g.x, g.y)) {
        if (m._vy > 0 && m._posY < g.y) { // Mario saute dessus
          g.active = false;
          m._vy = JUMP_FORCE / 1.5;
          score += 150;
        } else {
          this.blesserMario();
        }
      }
    }

    // drapeau de fin de niveau
    let flag = this._level.pos_flag;
    if (flag) {
      let toucheX = m._posX < flag.x + TILE_SIZE && m._posX + TILE_SIZE > flag.x;
      let toucheY = m._posY < flag.y + TILE_SIZE && m._posY + TILE_SIZE > flag.y - 360;
      if (toucheX && toucheY) {
        score += 500;
        this.niveauChoisi++;
        if (this.niveauChoisi > 5) modeCourant = "Win";
        else this.chargerNiveau(this.niveauChoisi);
      }
    }
    if (score < 0) score = 0;
  }

  drawIt() {
    this.cameraX = this._mario._posX - 266;
    if (this.cameraX < 0) this.cameraX = 0;
    let finDuNiveau = this._level._nbTilesX * TILE_SIZE - width;
    if (this.cameraX > finDuNiveau) this.cameraX = finDuNiveau;

    push();
    translate(-this.cameraX, 0);
    let startX = this.cameraX - (this.cameraX % width);
    image(img.fond, startX, 0, width, height);
    image(img.fond, startX + width, 0, width, height);
    for (let p of this._plants) p.drawIt();
    this._level.drawIt();
    for (let it of this._items) it.drawIt();
    for (let g of this._goombas) g.drawIt();
    this._mario.drawIt();
    pop();

    fill(255);
    textFont("Arial");
    textSize(24);
    textAlign(LEFT);
    text("Score: " + score, 40, 40);
    textAlign(RIGHT);
    text("Niveau " + this.niveauChoisi + "/5", width - 40, 40);
    textAlign(LEFT);

    if (this._pause) this.afficherMenuPause();
  }

  handleKeyPressed() {
    if (keyCode === ESCAPE) { this._pause = !this._pause; return; }
    if (this._pause) return;
    let k = key.toLowerCase();
    if (keyCode === LEFT_ARROW || k === "q") this._mario.setMove(-1);
    if (keyCode === RIGHT_ARROW || k === "d") this._mario.setMove(1);
    if (keyCode === UP_ARROW || k === "z" || k === " ") this._mario.jump();
  }

  handleKeyReleased() {
    let k = key.toLowerCase();
    if (keyCode === LEFT_ARROW || keyCode === RIGHT_ARROW || k === "q" || k === "d") {
      this._mario.setMove(0);
    }
  }

  handleMouse() {
    if (this._pause) {
      if (this._btnReprendre.Presse()) this._pause = false;
      if (this._btnQuitterPause.Presse()) { // exit() n'existe pas sur le web : retour au menu
        this._pause = false;
        modeCourant = "Menu";
      }
    }
  }

  afficherMenuPause() {
    fill(0, 180);
    rect(0, 0, width, height);
    textAlign(CENTER, CENTER);
    fill(255);
    text("PAUSE", width / 2, height / 2 - 180);
    this._btnReprendre.drawIt("Reprendre", 26, color(255, 0, 0));
    this._btnQuitterPause.drawIt("Quitter", 26, color(255, 0, 0));
  }

  drawMenu() {
    image(img.fondStart, 0, 0, width, height);
    fill(0, 120);
    noStroke();
    rect(0, 0, 300, height);

    fill(255);
    textFont("Arial");
    textSize(38);
    textAlign(LEFT, CENTER);
    text("SUPER MARIO", 20, 120);
    this._btnPLay.drawIt("JOUER", 30, color(220, 40, 40));
    this._btnNiveaux.drawIt("NIVEAUX", 26, color(40, 40, 220));
    if (this.afficherNiveaux) {
      fill(0, 180);
      rect(280, 70, 260, 450);
      for (let i = 0; i < 5; i++) {
        this._btnLevels[i].drawIt("NIVEAU " + (i + 1), 22, color(50, 180, 50));
      }
    }
  }
}
