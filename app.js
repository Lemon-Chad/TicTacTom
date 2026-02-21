'use strict'
const boardDiv = document.getElementById("gameBoard");
const playText = document.getElementById('playText');
const spaces = [0, 0, 0, 0, 0, 0, 0, 0, 0]
const markers = ["-","X","Ω","Z","Y","Q","W","M","N","L","V","A","B","C","D","E","F","G","1","2","3","4","5","6","7","8","9"];
const restartBtn = document.getElementById('restartBtn');
const urlParams = new URLSearchParams(window.location.search);
let agents = [];

const size = urlParams.get('size'); const players = urlParams.get('players'); const winRange = urlParams.get('winrange'); const aiActive = urlParams.get('ai') ? true : false; const animations = urlParams.get('animated') ? true : false;
//const aiActive = true; const size = 3; const players = 2; const winRange = 3;

const phrases = [`Let's Play`, `Again`, `Rewind`, `Another round`, `Playing once More`, `Another Play`, `Back for more?`, `Still playing?`, `Rematch`, `Start over`, `Reboot`, 'Trying again?', 'Back to square one', 'Maybe this time'].map(item => item.replace(/o/g, 'O').replace(/O/g, 'Ω'));
function copy2D(arr) {
    return arr.map(function(r) {return r.slice();});
}

const flatten = (arr2d, n=0) => [].concat(...n > 0 ? flatten(arr2d, n - 1) : arr2d);

const choice = myArray => myArray[Math.floor(Math.random()*myArray.length)];

const unique = (arr) => [...new Set(arr)];

const remove = (arr, value) => arr.filter(item => {return item !== value});

function pointIn(arr, point) {
    for (let x of arr) {
        if (x[0] == point[0] && x[1] == point[1]) {return true;}
    }
    return false;
}

function popPoint(arr, point) {
    arr.forEach((x, index) => {
        if (x[0] == point[0] && x[1] == point[1]) { arr.splice(index, 1); }
    });
}

const inPx = px => `${px}px`;

async function rewriteText(textElem, newText, delay=25) {
    if (!animations) {textElem.innerText = newText; return;}
    let newString = textElem.innerText;
    const pause = async () => new Promise(r => setTimeout(r, delay));
    while (newString.length > 0 && newString != newText.charAt(0)) {
        newString = newString.slice(0, -1).length > 0 ? newString.slice(0, -1) : newText.charAt(0);
        textElem.innerText = newString;
        await pause();
    }
    for (let char of newText.substring(1)) {
        newString += char;
        textElem.innerText = newString;
        await pause();
    }
}

class Game {
    constructor (size = 3, win_range = 3, players = 2) {
        this._board = [];
        this.size = size;
        this.wr = win_range;
        this.boxes = [];
        this.currentPlayer = 1;
        this.players = players;
        for (let y = 0; y < size; y++) { this._board.push([]); for (let x = 0; x < size; x++) {
            this._board[y].push(0); 
        }}
        for (let i = 0; i < size * size; i++) {
            let newBox = document.createElement("div");
            newBox.className = 'box'; newBox.id = i;
            boardDiv.appendChild(newBox);
            this.boxes.push(newBox);
        }
    }
    get empty() {
        return flatten(this._board.map((row, y) => row.map((column, x) => {
            if (column == 0) {return [x, y];}
        }).filter(x => x)));
    }
    place(c, player) {
        if (pointIn(this.empty, c)) {
            this._board[c[1]][c[0]] = player; return true;
        } return false;
    }
    get board() {
        let b = ''
        this._board.forEach(row => {row.forEach(
        piece => {b += `${markers[piece]} `}
        ); b += '\n'});
        return b
    }
    indexToCoords(i) {
        return [i - Math.floor(i / this.size) * this.size, Math.floor(i / this.size)]
    }
    coordsToIndex(c) {
        return c[0] + (c[1] * this.size);
    }
    inherit(another) {
        this._board = copy2D(another._board);
    }
    clone() {
        let newGame = new Game(this.size, this.win_range, this.players);
        newGame.inherit(this);
        return newGame;
    }
    marked(player) {
        let marked = [];
        for (let i = 0; i < this.size; i++) { for (let j = 0; j < this.size; j++) {
            if (this._board[i][j] == player) {marked.push([j, i])}
        }} return marked;
    }
    enemarked(player) {
        let marked = [];
        for (let i = 0; i < this.size; i++) { for (let j = 0; j < this.size; j++) { 
            if (this._board[i][j] != player && this._board[i][j] > 0) {marked.push([j, i])}
        }} return marked;
    }
    future_score(pl, c) {
        const x = this.clone(); x.place(c, pl); return x.score(pl);
    }
    score(pl) {
        let marked = this.marked(pl); let score = 0; let enemarked = this.enemarked(pl);
        for (const mark of marked) {
            var local = {};
            local.h = 0; local.v = 0; local.d1 = 0; local.d2 = 0
            for (let b = 0; b < this.wr; b++) {
                const k = {
                    "h":[mark[0] + b, mark[1]],
                    "v":[mark[0], mark[1] + b],
                    "d1":[mark[0] + b, mark[1] + b],
                    "d2":[mark[0] - b, mark[1] + b]
                }
                for(let [value, key] of Object.entries(k)){
                    if (pointIn(marked, key)) {
                        local[value] += 1; score += 5 ** local[value];
                    } else if (pointIn(enemarked, key)) {
                        score -= 5 ** local[value];
                    }
                    if (local[value] == this.wr) {return 9999999999999 + score;}
                }
            }
        }
        return score;
    }
    won(pl) {
        let marked = this.marked(pl); let score = 0; let final = false;
        for (const mark of marked) {
            var local = {}; 
            local.h = 0; local.v = 0; local.d1 = 0; local.d2 = 0
            for (let b = 0; b < this.wr; b++) {
                const k = {
                    "h":[mark[0] + b, mark[1]],
                    "v":[mark[0], mark[1] + b],
                    "d1":[mark[0] + b, mark[1] + b],
                    "d2":[mark[0] - b, mark[1] + b]
                };
                for(let [value, key] of Object.entries(k)){
                    if (pointIn(marked, key)) {
                        local[value] += 1;
                    }
                    if (local[value] == this.wr) {final = true; return true;}
                }
            }
        }
        return final;
    }
    drawBoard() {
        this.boxes.forEach((box, index) => {
            let styleString = `width: ${450 / this.size}px;height: ${450 / this.size}px;font-size: 2px; `;
            if (index < (this.size - 1) * this.size) {
                styleString += `border-bottom: 3px solid var(--lines);`;
            } if (index % this.size !== 0) {
                styleString += `border-left: 3px solid var(--lines);`;
            }
            let shadow = `text-shadow: `;
            for (let i = 1; i < Math.floor(3 / this.size * 20); i++) {
                shadow += `0px ${i}px var(--darkbox), `
            }
            box.style = styleString + shadow.slice(0, -2) + ';';
            box.addEventListener('click', e => boxClicked(this, e));
        })
    }
    advancePlayer() {
        this.currentPlayer = (this.currentPlayer == this.players) ? 1 : (this.currentPlayer + 1);
    }
    get state() {
        let string = ''; flatten(this._board, 1).forEach(x => {string += x.toString();}); return string;
    }
}

class Agent {
    constructor (env, piece, depth=4) {
        this.env = env;
        this.piece = piece;
        this.memory = {};
        this.depth = depth;
    }
    combinedScore(g) {
        let score = 0; 
        for (let i = 1; i <= g.players; i++) {score += (i == this.piece) ? g.score(i) : -g.score(i);}
        return score;
    }

    tryMove(env, n, s) {
        if (n <= 0) {return s;}
        let bestMove;
        let bestScore;

        for (const c of env.empty) {
            const g = env.clone();
            env.place(c, this.piece);
            for (let e = 1; e < g.players; e++){
                if (e == this.piece) {continue;}
                let enemyBestMove; let enemyBestScore;
                for (const ec of g.empty) {
                    const p = g.future_score(e, ec);
                    if (p > enemyBestScore || !enemyBestScore) {
                        enemyBestMove = ec;
                        enemyBestScore = p;
                    }
                }
                g.place(enemyBestMove, e);
                if (g.won(e)) {
                    return s - 50000;
                }
            }

            let score = s;
            for (let p = 1; p <= g.players; p++){ score += (p == this.piece) ? g.score(p) : -g.score(p); }

            if (g.won(this.piece)) {return score;}
            score = this.tryMove(g, n - 1, score);

            if (score > bestScore || !bestScore){
                bestScore = score;
                bestMove = c;
            }
        }
        return s + bestScore;
    }
    action () {
        const state = this.env.state;
        if (!(state in this.memory)) {
            let bestMove; let bestScore;
            const state = this.env.state;

            for (const c of this.env.empty) {
                const g = this.env.clone();
                g.place(c, this.piece);
                let score = 0;
                let someWon = false;

                for (let e = 1; e < g.players; e++){
                    if (e == this.piece) {continue;}
                    let enemyBestMove; let enemyBestScore;
                    for (const ec of g.empty) {
                        const p = g.future_score(e, ec);
                        if (p > enemyBestScore || !enemyBestScore) {
                            enemyBestMove = ec;
                            enemyBestScore = p;
                        }
                    }
                    g.place(enemyBestMove, e);
                    if (g.won(e)) {
                        score -= 50000; someWon = true;
                    }
                }

                someWon = (g.won(this.piece)) ? true : someWon;
                for (let p = 1; p <= g.players; p++){ score += (p == this.piece) ? g.score(p) : -g.score(p); }

                score = (someWon) ? score : this.tryMove(g, self.depth - 1, score);
                if (score > bestScore || !bestScore) {
                    bestScore = score;
                    bestMove = c;
                }
            }

            this.memory[state] = bestMove;
        }
        boxClicked(this.env, document.getElementById(this.env.coordsToIndex(this.memory[state])));
    }
}

function boxClicked(g, e) {
    if (g.won(g.currentPlayer)) { return; }
    if (!(e instanceof HTMLDivElement)) { e = e.target; }
    const id = g.indexToCoords(e.id);
    if (!g._board[id[1]][id[0]]) {
        g._board[id[1]][id[0]] = g.currentPlayer; e.innerText = markers[g.currentPlayer];
        if (animations) {
            new Promise(async function(resolve, reject){
                let fontsize = e.style.fontSize;
                while (parseInt(fontsize) < 450 / g.size) { 
                    fontsize = inPx((parseInt(fontsize) + 5) ** 1.01); e.style.fontSize = fontsize;
                    await new Promise(r => setTimeout(r, 1))
                }
                while (parseInt(fontsize) > 450 / g.size) { 
                    fontsize = inPx(Math.max(450 / g.size, parseInt(fontsize) * .99)); e.style.fontSize = fontsize;
                    await new Promise(r => setTimeout(r, 1))
                }
                resolve();
            })
        } else {
            e.style.fontSize = inPx(450 / g.size);
        }
        if (g.won(g.currentPlayer)) {
            rewriteText(playText, `${markers[g.currentPlayer]} has wΩn!`); return;
        }
        g.advancePlayer();
        if (aiActive && g.currentPlayer > 1) {
            agents.filter(agent => agent.piece == g.currentPlayer)[0].action(g.state);
        }
    }
}

function initializeAI(g) {
    agents = [];
    if (aiActive) { for (let i = 2; i <= players; i++) {
        agents.push(new Agent(g, i, 2));
    }}
}

let game = new Game(size, winRange, players);
game.drawBoard(); initializeAI(game);


async function restart(){
    for (const element of document.querySelectorAll('.box')) {
        if (element.innerText.length == 0) {continue;}
        if (!animations) {break;}
        element.id = "deadbox";
        let fontsize = element.style.fontSize;
        while (parseInt(fontsize) > 0) { 
            fontsize = inPx(Math.max(parseInt(fontsize)) / 1.15, 0); element.style.fontSize = fontsize;
            await new Promise(r => setTimeout(r, 1));
        } element.innerText = '';
    } document.querySelectorAll('.box').forEach(elem => elem.parentNode.removeChild(elem));
    rewriteText(playText, choice(phrases), 50);
    game = new Game(size, winRange, players);
    game.drawBoard(); agents.forEach(agent => agent.env = game);
}

restartBtn.addEventListener('click', restart);
