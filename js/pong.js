console.log('BREAKOUT');

// Setup de ambiente
const lienzo = document.getElementById('lienzo');
const ctx = lienzo.getContext('2d');

// Dimensiones del lienzo
const { width, height } = lienzo; // Ancho y altura del lienzo

// GameArea
const HUDheight = 50;
const gameMargin = 10;
const gameArea = {
    x1: gameMargin, y1: HUDheight,
    x2: width - gameMargin, y2: height - gameMargin,
};

// Paleta de colores (PICO-8)
const paleta = [
	'#000000', '#1D2B53', '#7E2553', '#008751', '#AB5236', '#5F574F',
	'#C2C3C7', '#FFF1E8', '#FF004D', '#FFA300', '#FFEC27', '#00E436',
	'#29ADFF', '#83769C', '#FF77A8', '#FFCCAA',
];

// Vars globales del juego
let puntosJugador1 = 0;
let puntosJugador2 = 0;

let juegoIniciado = false;
let juegoFinalizado = false;

let pelota = null;

function cls ()
{
	ctx.clearRect(0, 0, width, height);
}

function rectFill (x1, y1, x2, y2, c)
{
	ctx.fillStyle = paleta[c];
	ctx.fillRect(
		x1, y1,									// Punto inicial
		Math.max(x1, x2) - Math.min(x1, x2),	// Ancho
		Math.max(y1, y2) - Math.min(y1, y2)		// Alto
	);
}

function circFill (x, y, r, c)
{
	ctx.beginPath();
	ctx.fillStyle = paleta[c];
	ctx.arc(x, y, r, 0, Math.PI*2);
	ctx.fill();
	ctx.closePath();
}

function textFill (txt, x, y, c, style = 'bold 30px sans', align = 'left', baseline = 'top')
{
	ctx.font = style;
	ctx.textAlign = align;
	ctx.textBaseline = baseline;
	ctx.fillStyle = paleta[c];

	ctx.fillText(txt, x, y)
}

function textWidth (txt)
{
	ctx.font = 'bold 30px sans';
	ctx.textAlign = 'left';
	ctx.textBaseline = 'top';

	return ctx.measureText(txt).width;
}

function colision (a, b)
{
    return !(
        a.x + a.hitbox.x1 > b.x + b.hitbox.x2
        || a.x + a.hitbox.x2 < b.x + b.hitbox.x1
        || a.y + a.hitbox.y1 > b.y + b.hitbox.y2
        || a.y + a.hitbox.y2 < b.y + b.hitbox.y1
    );
}

let ent_paleta = [];

function showPaleta (mostrar = true)
{
    if (mostrar)
    {
        for (let i = 0, l = 16; i < l; i++)
        {
            const e = new ColorPaleta();
            e.width = 50;
            e.height = 50;
            e.color = i;

            e.x = (i % 4) * 50;
            e.y = Math.floor(i / 4) * 50;

            ent_paleta.push(e);
        }
    }
    else
    {
        for (const e of ent_paleta)
        {
            e.remove();
        }

        ent_paleta = [];
    }
}

function removeDecoys() {
    for (let i = Entidad.entidades.length - 1; i >= 0; i--) {
        const e = Entidad.entidades[i];
        if (e instanceof Pelota && e.isDecoy) {
            Entidad.entidades.splice(i, 1);
        }
    }
}

function removePowerUps() {
    for (let i = Entidad.entidades.length - 1; i >= 0; i--) {
        const e = Entidad.entidades[i];
        if (e instanceof PowerUp) {
            Entidad.entidades.splice(i, 1);
        }
    }
}



class Control
{
    // Singleton
    static instance = null;

    // Teclas
    static w = false;
    static s = false;

    static up = false;
    static down = false;

    static skillLeft = false;
    static skillRight = false;

    constructor ()
    {
        window.addEventListener('keydown',  Control.manageControl);
        window.addEventListener('keyup',    Control.manageControl);
        
    }

    static getInstance ()
    {
        if (Control.instance === null)
        {
            Control.instance = new Control();
        }

        return Control.instance;
    }

    static manageControl (evt)
    {
        switch(evt.code)
        {
            case 'KeyW':
                Control.w = evt.type === 'keydown';
                break;

            case 'KeyS':
                Control.s = evt.type === 'keydown';
                break;

            case 'ArrowUp':
                Control.up = evt.type === 'keydown';
                break;

            case 'ArrowDown':
                Control.down = evt.type === 'keydown';
                break;
            case 'KeyE':
                Control.skillLeft = evt.type === 'keydown';
                break;
            case 'Enter':
                Control.skillRight = evt.type === 'keydown';
                if (evt.type === 'keydown') evt.preventDefault();
                break;
        }
    }
}

class Entidad
{
	static entidades = [];
    #width = 10;
    #height = 10;

	constructor ()
	{
		this.x = 0;
		this.y = 0;
		this.color = 0;

        this.velocidad = 0;
        this.dx = 0;
        this.dy = 0;

        this.hitbox = {
            x1: 0, y1: 0,
            x2: 0, y2: 0,
        };

		Entidad.entidades.push(this);
	}

    get width ()
    {
        return this.#width;
    }

    set width (val)
    {
        this.#width = val;
        this.hitbox.x2 = val;

        return val;
    }

    get height ()
    {
        return this.#height;
    }

    set height (val)
    {
        this.#height = val;
        this.hitbox.y2 = val;
        return val;
    }

	update ()
	{
        this.x += this.dx;
        this.y += this.dy;
	}

	draw ()
	{
		rectFill(
			this.x, 
			this.y, 
			this.x + this.width,
			this.y + this.height,
			this.color
		);

        if (this.debug)
        {
            ctx.strokeStyle = '#00ff00';
            ctx.strokeRect(
                this.x + this.hitbox.x1, 
                this.y + this.hitbox.y1, 
                this.hitbox.x2 - this.hitbox.x1, 
                this.hitbox.y2 - this.hitbox.y1, 
            );
        }
	}

    remove ()
    {
        const ind = Entidad.entidades.indexOf(this);
        Entidad.entidades.splice(ind, 1);
    }
}

class ColorPaleta extends Entidad
{
    draw ()
    {
        super.draw();

        textFill(this.color, this.x + 10, this.y + 20, 
        this.color == 7 ? 0 : 7);
    }
}

class Paleta extends Entidad
{
    constructor(x, y, arriba, abajo)
    {
        super();

        this.x = x;
        this.y = y;

        this.width = 20;
        this.height = 100;

        this.color = 12;

        this.velocidad = 6;

        this.teclaArriba = arriba;
        this.teclaAbajo = abajo;
    }

    update()
    {
        this.dy = 0;

        if (this.frozenUntil && Date.now() < this.frozenUntil) {
            this.dy = 0;
            return; // no se mueve mientras está congelada
        }

        if (Control[this.teclaArriba])
            this.dy -= this.velocidad;

        if (Control[this.teclaAbajo])
            this.dy += this.velocidad;

        super.update();

        if (this.y < gameArea.y1)
            this.y = gameArea.y1;

        if (this.y > gameArea.y2 - this.height)
            this.y = gameArea.y2 - this.height;
    }

    onColision()
    {
        this.color = this.color == 12 ? 8 : 12;

        setTimeout(() => {
            this.color = 12;
        },100);
    }
}

class Pelota extends Entidad
{
    #radio = 8;
    #ultimaPaleta = null;

    constructor ()
    {
        super();
        super.width = this.#radio * 2;
        super.height = this.#radio * 2;
        this.color = 7;
        this.dx = 0;
        this.dy = 0;
        this.posicionInicial();
    }

    posicionInicial ()
    {
        // Centrar la pelota
        this.#radio = Math.max(6, Math.floor((gameArea.x2 - gameArea.x1) * 0.01));
        super.width = this.#radio * 2;
        super.height = this.#radio * 2;

        this.x = Math.floor((gameArea.x2 + gameArea.x1) / 2 - this.#radio);
        this.y = Math.floor((gameArea.y1 + gameArea.y2) / 2 - this.#radio);
        this.dx = 0;
        this.dy = 0;
        this.#ultimaPaleta = null;
    }

    resetMovimiento ()
    {
        // Espera breve y sirve hacia un lado aleatorio
        const speed = 4;
        this.dx = 0; this.dy = 0;
        setTimeout(() => {
            const ang = (Math.random() * 0.6) - 0.3;
            const dir = Math.random() < 0.5 ? -1 : 1;
            this.dx = Math.cos(ang) * speed * dir;
            this.dy = Math.sin(ang) * speed;
        }, 250);
    }

    update ()
    {
        if (!juegoIniciado || juegoFinalizado) return;

        super.update();
        
        
        if (this._speedBoost && Date.now() > this._speedBoost.expiresAt) {
            const prev = this._speedBoost;
            if (typeof prev.prevDx === 'number' && typeof prev.prevDy === 'number') {
                this.dx = prev.prevDx;
                this.dy = prev.prevDy;
            } else {
                this.dx /= 1.5;
                this.dy /= 1.5;
            }
            delete this._speedBoost;
        }


        if (this.y <= gameArea.y1) {
            this.y = gameArea.y1;
            this.dy *= -1;
        } else if (this.y + this.height >= gameArea.y2) {
            this.y = gameArea.y2 - this.height;
            this.dy *= -1;
        }
        

        // Colisiones con paletas y entidades
        for (const e of Entidad.entidades)
        {
            if (e === this) continue;

            if (colision(this, e))
            {
                //dar powerup al ultimo jugador que golpeo la pelota
                if (e instanceof PowerUp) {
                    const picker = this._ultimaPaleta || nearestPaletaTo(this);
                    if (picker) e.onCollectedBy(picker);
                    continue;
                }

                if (e instanceof Paleta)
                {
                    if (this.x + this.width / 2 < e.x + e.width / 2) {
                        this.x = e.x + e.width;
                    } else {
                        this.x = e.x - this.width;
                    }

                    // calcular ángulo según punto de impacto
                    const rel = (this.y + this.height/2) - (e.y + e.height/2);
                    const norm = rel / (e.height/2);
                    const maxAngle = Math.PI / 3;
                    const angle = norm * maxAngle;

                    const speed = Math.min(10, Math.hypot(this.dx, this.dy) + 0.25);

                    // Dirección según si fue la paleta izquierda o derecha
                    const toRight = (e.x < (gameArea.x1 + gameArea.x2)/2);
                    this.dx = Math.cos(angle) * speed * (toRight ? 1 : -1);
                    this.dy = Math.sin(angle) * speed;

                    if (this._speedBoost && this._speedBoost.revertOnBounce) {
                        const prev = this._speedBoost;
                        if (typeof prev.prevDx === 'number' && typeof prev.prevDy === 'number') {
                            this.dx = prev.prevDx;
                            this.dy = prev.prevDy;
                        } else {
                            this.dx /= 1.5;
                            this.dy /= 1.5;
                        }
                        delete this._speedBoost;
                    }


                    // registrar última paleta que tocó
                    this.#ultimaPaleta = e;
                    this._ultimaPaleta = e;

                    if (e.onColision !== undefined) e.onColision(this);
                } else {
                    let pdy = this.dy;
                    this.y -= pdy;
                    if (!colision(this, e)) this.dy *= -1;
                    this.y += pdy;

                    let pdx = this.dx;
                    this.x -= pdx;
                    if (!colision(this, e)) this.dx *= -1;
                    this.x += pdx;
                }
            }
        }

        // calcular puntos

        if (!this.isDecoy && this.x + this.width < gameArea.x1)
        {
            puntosJugador2 += 1;
            comprobarPuntoFin();
            removeDecoys();
            removePowerUps();
            return;
        }
        else if (!this.isDecoy && this.x > gameArea.x2)
        {
            puntosJugador1 += 1;
            comprobarPuntoFin();
            removeDecoys();
            removePowerUps();
            return;
        }
    }

    draw ()
    {
        circFill(
            this.x + this.#radio,
            this.y + this.#radio,
            this.#radio,
            this.color
        );
    }
}

class PowerUp extends Entidad {
    // types: 'shrink', 'freezeProjectile', 'speedBall', 'decoy'
    constructor(type, x, y) {
        super();
        this.type = type;
        this.x = x;
        this.y = y;
        this.width = 40;    // aumento de tamaño
        this.height = 40;
        this.color = (type === 'shrink') ? 9 :
                     (type === 'freezeProjectile') ? 3 :
                     (type === 'speedBall') ? 11 : 13;
        this.created = Date.now();
    }

    update() {
        if (Date.now() - this.created > 12000) this.remove();
    }

    draw() {
        rectFill(this.x, this.y, this.x + this.width, this.y + this.height, this.color);
        ctx.fillStyle = '#000';
        ctx.font = 'bold 14px sans';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const cx = this.x + this.width/2;
        const cy = this.y + this.height/2;
        const label = this.type === 'shrink' ? 'S' :
                      this.type === 'freezeProjectile' ? 'P' :
                      this.type === 'speedBall' ? 'F' : 'D';
        ctx.fillText(label, cx, cy);
    }

    onCollectedBy(collectorPaleta) {
        collectorPaleta.skill = {
            type: this.type,
            cooldown: 5000,
            nextAvailable: Date.now() // disponible para usar inmediatamente
        };
        collectorPaleta.color = 14;
        setTimeout(() => collectorPaleta.color = 12, 150);
        this.remove();
    }
}


class Projectil extends Entidad {
    constructor(x,y,dir,owner) {
        super();
        this.x = x; this.y = y;
        this.width = 8; this.height = 8;
        this.dx = dir * 8;
        this.dy = 0;
        this.color = 9;
        this.owner = owner;
        this.life = 3000;
        this.created = Date.now();
    }

    update() {
        super.update();
        for (const e of Entidad.entidades) {
            if (e === this || e === this.owner) continue;
            if (e instanceof Paleta && colision(this, e)) {
                e.frozenUntil = Date.now() + 2000;
                e.color = 3;
                setTimeout(()=> e.color = 12, 600);
                this.remove();
                return;
            }
        }
        if (Date.now() - this.created > this.life) this.remove();
    }

    draw() {
        rectFill(this.x, this.y, this.x+this.width, this.y+this.height, this.color);
    }
}

let lastPowerSpawn = 0;
const POWER_SPAWN_INTERVAL = 8000;

function spawnRandomPowerUp() {
    const types = ['shrink', 'freezeProjectile', 'speedBall', 'decoy'];
    const type = types[Math.floor(Math.random() * types.length)];
    // intentar ubicar sin solaparse con paletas
    for (let attempts = 0; attempts < 8; attempts++) {
        const x = Math.random() * (gameArea.x2 - gameArea.x1 - 80) + gameArea.x1 + 40;
        const y = Math.random() * (gameArea.y2 - gameArea.y1 - 80) + gameArea.y1 + 40;
        const temp = { x, y, width: 30, height: 30, hitbox: { x1:0, y1:0, x2:30, y2:30 } };
        let collideAny = false;
        for (const e of Entidad.entidades) {
            if (e instanceof Paleta) {
                if (colision(temp, e)) { collideAny = true; break; }
            }
        }
        if (!collideAny) { new PowerUp(type, x, y); return; }
    }
    // si no se encontró lugar, spawnear en centro seguro
    new PowerUp(type, (gameArea.x1 + gameArea.x2)/2 - 15, (gameArea.y1 + gameArea.y2)/2 - 15);
}


function nearestPaletaTo(pelota) {
    let best = null; let bestDist = 1e9;
    for (const ent of Entidad.entidades) {
        if (ent instanceof Paleta) {
            const dx = (ent.x + ent.width/2) - (pelota.x + pelota.width/2);
            const dy = (ent.y + ent.height/2) - (pelota.y + pelota.height/2);
            const d = Math.hypot(dx, dy);
            if (d < bestDist) { bestDist = d; best = ent; }
        }
    }
    return best;
}

Paleta.prototype.useSkill = function() {
    if (!this.skill) return false;
    const now = Date.now();
    if (this.skill.nextAvailable && now < this.skill.nextAvailable) return false;
    const type = this.skill.type;

    if (type === 'shrink') {
        const opponent = (this.x < (gameArea.x1+gameArea.x2)/2) ? getRightPaleta() : getLeftPaleta();
        if (!opponent) return false;
        opponent.height = Math.max(24, opponent.height * 0.55);
        setTimeout(()=> opponent.height = 100, 5000);
    }
    else if (type === 'freezeProjectile') {
        const dir = (this.x < (gameArea.x1+gameArea.x2)/2) ? 1 : -1;
        const px = this.x + (dir>0? this.width : -10);
        const py = this.y + this.height/2 - 4;
        new Projectil(px, py, dir, this);
    }
    else if (type === 'speedBall') {
        const DURATION = 3500; 
        for (const e of Entidad.entidades) {
            if (e instanceof Pelota) {
                if (!e._speedBoost) {
                    // guardar estado previo
                    e._speedBoost = {
                        prevDx: e.dx,
                        prevDy: e.dy,
                        expiresAt: Date.now() + DURATION,
                        revertOnBounce: true
                    };
                    e.dx *= 1.5;
                    e.dy *= 1.5;
                } else {
                    e._speedBoost.expiresAt = Date.now() + DURATION;
                }
            }
        }
    }
    else if (type === 'decoy') {
        const fake = new Pelota();
        fake.x = this.x + (this.x < (gameArea.x1+gameArea.x2)/2 ? this.width+4 : -fake.width-4);
        fake.y = this.y + this.height/2 - fake.height/2;
        const ang = (Math.random()*0.6)-0.3;
        const dir = (this.x < (gameArea.x1+gameArea.x2)/2) ? 1 : -1;
        fake.dx = Math.cos(ang)*3*dir;
        fake.dy = Math.sin(ang)*3;
        fake.isDecoy = true;
        setTimeout(()=> {
            fake.remove();
        }, 4000);
    }

    this.skill.nextAvailable = now + (this.skill.cooldown || 5000);
    this.skill = null;
    return true;
};

function getLeftPaleta() {
    for (const e of Entidad.entidades) if (e instanceof Paleta && e.x < (gameArea.x1+gameArea.x2)/2) return e;
    return null;
}
function getRightPaleta() {
    for (const e of Entidad.entidades) if (e instanceof Paleta && e.x > (gameArea.x1+gameArea.x2)/2) return e;
    return null;
}

function handleSkillInput() {
    const left = getLeftPaleta();
    const right = getRightPaleta();

    if (Control.skillLeft && left) {
        left.useSkill();
        Control.skillLeft = false; 
    }
    if (Control.skillRight && right) {
        right.useSkill();
        Control.skillRight = false;
    }
}


function hud()
{
    ctx.strokeStyle = paleta[13];

    ctx.strokeRect(
        gameArea.x1,
        gameArea.y1,
        gameArea.x2-gameArea.x1,
        gameArea.y2-gameArea.y1
    );

    for(let y=gameArea.y1; y<gameArea.y2; y+=30)
    {
        rectFill(
            width/2-3,
            y,
            width/2+3,
            y+15,
            6
        );
    }

    // Marcador

    textFill(
        puntosJugador1,
        width/2-50,
        10,
        7,
        'bold 40px sans',
        'center'
    );

    textFill(
        puntosJugador2,
        width/2+50,
        10,
        7,
        'bold 40px sans',
        'center'
    );

    const left = getLeftPaleta();
    if (left && left.skill) {
        const type = left.skill.type;
        const next = left.skill.nextAvailable || 0;
        const now = Date.now();
        const cd = Math.max(0, (next - now));
        // texto
        textFill(type ? type.toUpperCase() : '', width/2-140, 10, 7, 'bold 16px sans', 'left', 'top');
        // barra cooldown (50x8)
        ctx.fillStyle = '#444';
        ctx.fillRect(width/2-140, 36, 50, 8);
        if (cd <= 0) ctx.fillStyle = '#6f6';
        else {
            ctx.fillStyle = '#f66';
            const w = Math.max(0, 50 * (1 - (cd / (left.skill.cooldown || 5000))));
            ctx.fillRect(width/2-140, 36, w, 8);
        }
    }

    const right = getRightPaleta();
    if (right && right.skill) {
        const type = right.skill.type;
        const next = right.skill.nextAvailable || 0;
        const now = Date.now();
        const cd = Math.max(0, (next - now));
        textFill(type ? type.toUpperCase() : '', width/2+120, 10, 7, 'bold 16px sans', 'left', 'top');
        ctx.fillStyle = '#444';
        ctx.fillRect(width/2+120, 36, 50, 8);
        if (cd <= 0) ctx.fillStyle = '#6f6';
        else {
            ctx.fillStyle = '#f66';
            const w = Math.max(0, 50 * (1 - (cd / (right.skill.cooldown || 5000))));
            ctx.fillRect(width/2+120, 36, w, 8);
        }
    }


    if(!juegoIniciado)
    {
        textFill(
            "Presione INICIAR",
            width/2,
            height/2,
            10,
            'bold 35px sans',
            'center',
            'middle'
        );
    }

    if(juegoFinalizado)
    {
        ctx.fillStyle="#0008";
        ctx.fillRect(0,0,width,height);

        textFill(
            puntosJugador1>puntosJugador2?
            "GANA JUGADOR 1":
            "GANA JUGADOR 2",
            width/2,
            height/2,
            8,
            'bold 40px sans',
            'center',
            'middle'
        );
    }
}

// comprobar puntos para reiniciar o terminar partido
function comprobarPuntoFin()
{
    // si  alguien llega a 10 finaliza el pertido
    const WIN_SCORE = 10;
    if (puntosJugador1 >= WIN_SCORE || puntosJugador2 >= WIN_SCORE)
    {
        juegoFinalizado = true;
        juegoIniciado = false;
        if (pelota) { pelota.dx = 0; pelota.dy = 0; pelota.posicionInicial(); }
        return;
    }

    if (pelota)
    {
        removeDecoys();
        removePowerUps();
        pelota.posicionInicial();
        pelota.resetMovimiento();
    }
}

function init()
{
    Control.getInstance();

    puntosJugador1 = 0;
    puntosJugador2 = 0;

    new Paleta(
        gameArea.x1 + 20,
        height/2-50,
        "w",
        "s"
    );

    new Paleta(
        gameArea.x2-40,
        height/2-50,
        "up",
        "down"
    );

    pelota = new Pelota();

    document
    .getElementById("btnInicio")
    .addEventListener("click", iniciarJuego);

    gameloop();
}

function iniciarJuego()
{
    puntosJugador1 = 0;
    puntosJugador2 = 0;

    juegoFinalizado = false;
    juegoIniciado = true;
    
    pelota.posicionInicial();
    pelota.resetMovimiento();
}

function update()
{
    if(juegoFinalizado)
        return;

    if(!juegoIniciado)
        return;

    for(const e of Entidad.entidades)
        e.update();
}

function draw ()
{
    cls();
    
	for (const e of Entidad.entidades)
	{
		e.draw();
	}

    // HUD
    hud();
}

function gameloop ()
{
    if (Date.now() - lastPowerSpawn > POWER_SPAWN_INTERVAL) {
        lastPowerSpawn = Date.now();
        spawnRandomPowerUp();
    }

    handleSkillInput()
	update();
	draw();

    // console.log(Control.flechaDerecha, Control.flechaIzquierda, Control.enter);

	requestAnimationFrame(gameloop);
}

init();
