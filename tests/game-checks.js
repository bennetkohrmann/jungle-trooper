// Prüfungen für das laufende Spiel. Im Browser auf index.html ausführen:
//   const s = document.createElement("script"); s.src = "tests/game-checks.js"; document.body.append(s);
//   (danach) gameChecks.etappe1()
// Jeder Eintrag in der Antwort hat einen Namen und true (bestanden) oder den falschen Wert.
window.gameChecks = {
  etappe1() {
    const r = {};
    const run = (n, dt = 0.05) => { for (let i = 0; i < n; i++) game.step(dt); };
    const eq = (name, actual, expected) => { r[name] = JSON.stringify(actual) === JSON.stringify(expected) ? true : actual; };

    // Treffer und Unverwundbarkeit
    game.start();
    game.spawn("snake", 70); game.step(0.016);
    eq("erster Treffer: Herzen und Blinken", [game.hearts, game.player.invuln > 0], [2, true]);
    game.spawn("snake", 70); game.step(0.016);
    eq("zweiter Treffer waehrend Blinken wird ignoriert", game.hearts, 2);
    run(26);
    game.spawn("snake", 70); game.step(0.016);
    eq("nach dem Blinken zaehlt der naechste Treffer", game.hearts, 1);

    // Schuss trifft Fledermaus
    game.start(); game.enemies = [];
    const bat = new Bat(400, 170); game.enemies.push(bat);
    game.bullets.push(new Bullet(360, bat.y + bat.h / 2 - 3, { x: 1, y: 0 }));
    for (let i = 0; i < 10 && game.kills === 0; i++) game.step(0.016);
    eq("Schuss: Abschuss gezaehlt", [game.kills, bat.dead], [1, true]);
    eq("Punkte folgen calcScore", game.score, calcScore(game.distance, game.kills));

    // Grosser Zeitschritt: der Schuss springt sonst ueber den Gegner
    game.start(); game.enemies = [];
    const snake = game.spawn("snake", 144); snake.y = 100;
    game.bullets.push(new Bullet(136, snake.y + snake.h / 2 - 3, { x: 1, y: 0 }));
    game.step(0.05);
    eq("kein Durchfliegen bei grossem Zeitschritt", snake.dead, true);

    // Schuss-Abklingzeit: kein Dauerfeuer
    game.start(); game.enemies = []; game.bullets = [];
    game.fire(); game.fire();
    eq("Abklingzeit: zwei Schuesse sofort -> einer", game.bullets.length, 1);
    // Schuesse fliegen aus dem Bild und verschwinden, darum zeigt fireCd an, ob gefeuert wurde (Wert springt auf FIRE_COOLDOWN).
    // (step begrenzt dt auf 0.05, darum in 0.05-Schritten laufen lassen; Gegner leeren, damit nichts trifft)
    const wait = (s) => { for (let i = 0; i < Math.round(s / 0.05); i++) { game.enemies = []; game.step(0.05); } };
    wait(CFG.FIRE_COOLDOWN - 0.3); game.fire();
    eq("Abklingzeit: kurz vor Ablauf kein Schuss", game.fireCd < CFG.FIRE_COOLDOWN, true);
    wait(0.35); game.fire();
    eq("Abklingzeit: nach Ablauf wieder ein Schuss", game.fireCd, CFG.FIRE_COOLDOWN);

    // Ohne Herzen ist das Spiel vorbei
    game.start(); game.hearts = 1; game.spawn("snake", 70); game.step(0.016);
    eq("Herzen 0 -> gameover", game.state, "gameover");

    // Fledermaus auf Kopfhoehe: trifft Stehende, Geduckte nicht
    const headBatHits = (duck) => {
      game.start(); game.enemies = [new Bat(560, CFG.GROUND_Y - 76)]; Input.duck = duck;
      for (let i = 0; i < 400 && game.enemies.length; i++) game.step(0.016);
      Input.duck = false;
      return game.hearts < 3;
    };
    eq("Kopfhoehen-Fledermaus trifft Stehende", headBatHits(false), true);
    eq("Kopfhoehen-Fledermaus verfehlt Duckende", headBatHits(true), false);

    // Spawner liefert Gegner
    game.start(); game.enemies = []; run(60);
    eq("Spawner erzeugt Gegner", game.enemies.length > 0 || game.hearts < 3, true);

    game.state = "menu";
    return r;
  },

  // Zwei Wege, Gegner und Extras (Etappe 2). Zufall wird pro Test abgeschaltet, Eingaben am Ende zurückgesetzt.
  etappe2() {
    const r = {};
    const eq = (name, actual, expected) => { r[name] = JSON.stringify(actual) === JSON.stringify(expected) ? true : actual; };
    const steps = (n, dt = 0.016) => { for (let i = 0; i < n; i++) game.step(dt); };
    const fresh = () => {
      game.start(); game.enemies = []; game.hearts = 999;
      game.spawnCd = 1e9; game.segCd = 1e9; game.pickupCd = 1e9;
      Input.jump = false; Input.duck = false; Input.fire = false; Input.aim = null;
    };

    // Plattformen
    fresh();
    game.platforms = [new Platform(40, 600)];
    Object.assign(game.player, { feet: 120, onGround: false, vy: 0 });
    steps(40);
    eq("Plattform: Spieler landet oben", [game.player.onGround, game.player.feet], [true, CFG.CANOPY_Y]);

    fresh();
    game.platforms = [new Platform(20, 120)];
    Object.assign(game.player, { feet: CFG.CANOPY_Y, onGround: true });
    steps(1);
    const stoodOn = game.player.onGround;
    game.platforms[0].x = -200; steps(1);
    const fell = !game.player.onGround;
    steps(60);
    eq("Plattform: wegscrollen laesst Spieler fallen", [stoodOn, fell, game.player.onGround, game.player.feet], [true, true, true, CFG.GROUND_Y]);

    fresh();
    game.platforms = [new Platform(40, 600)]; game.platforms[0].y = 250;
    Object.assign(game.player, { feet: 280, onGround: false, vy: -300 });
    steps(1);
    eq("Plattform: von unten springt man hindurch", [game.player.feet < 280, game.player.onGround], [true, false]);

    // Leiter und Liane
    fresh();
    game.platforms = [new Platform(60, 700)]; game.ladders = [new Ladder(game.player.x + 10)];
    Input.jump = true; steps(1);
    const grabbed = !!game.player.climbing && game.player.vy === 0;
    Input.jump = false; steps(30);
    eq("Leiter: Sprungtaste am Boden klettert", [grabbed, game.player.onGround, game.player.feet, game.player.climbing], [true, true, CFG.CANOPY_Y, null]);

    fresh();
    Input.jump = true; steps(1); Input.jump = false;
    eq("Ohne Leiter springt die Taste normal", [game.player.vy < 0, game.player.climbing], [true, null]);

    fresh();
    game.platforms = [new Platform(60, 700)]; game.vines = [new Vine(game.player.x + 10)];
    Object.assign(game.player, { feet: 240, onGround: false, vy: -100 }); steps(1);
    const vineGrab = !!game.player.climbing;
    steps(30);
    eq("Liane: Sprung in die Liane greift zu", [vineGrab, game.player.onGround, game.player.feet], [true, true, CFG.CANOPY_Y]);

    fresh();
    game.ladders = [new Ladder(game.player.x + 10)];
    Object.assign(game.player, { feet: 250, onGround: false, vy: 0 }); game.prevJump = true; Input.jump = true; steps(1); Input.jump = false;
    eq("Leiter: in der Luft keine Umwandlung durch gehaltene Taste", game.player.climbing, null);

    // Klettern: Leiter starr, Welt steht still, danach geht es weiter
    fresh();
    game.platforms = [new Platform(60, 700)]; const lad = new Ladder(game.player.x + 10); game.ladders = [lad];
    const dist0 = game.distance;
    Input.jump = true; steps(1); Input.jump = false;
    const still = [lad.x, game.platforms[0].x, game.distance];
    steps(10);
    eq("Klettern: Leiter und Welt stehen still", [game.player.climbing === lad, [lad.x, game.platforms[0].x, game.distance]], [true, still]);
    eq("Klettern: Distanz stand beim Greifen still", still[2], dist0);
    steps(30);
    const xAfter = game.platforms[0].x; steps(10);
    eq("Nach dem Klettern laeuft die Welt weiter", [game.player.climbing, game.platforms[0].x < xAfter], [null, true]);
    Object.assign(game.player, { feet: CFG.GROUND_Y, onGround: true, vy: 0 }); lad.x = game.player.x + 10; Input.jump = true; steps(1); Input.jump = false;
    eq("Benutzte Leiter greift nicht noch einmal", game.player.climbing, null);

    // Tasten: Zahlenblock (8 springen, 2 und 5 ducken) neben Leertaste, W/S und Pfeilen
    const key = (k, down) => dispatchEvent(new KeyboardEvent(down ? "keydown" : "keyup", { key: k }));
    const pressed = (k) => { key(k, true); const r = [Input.jump, Input.duck]; key(k, false); return r; };
    eq("Tasten: 8 springt, 2 und 5 ducken", [pressed("8"), pressed("2"), pressed("5"), pressed(" "), pressed("ArrowDown")], [[true, false], [false, true], [false, true], [true, false], [false, true]]);

    // Abschnitte (Plattform + Zugang)
    fresh();
    const sl = game.spawnSegment(700, { access: "ladder", bare: true });
    eq("Abschnitt: Plattform plus Leiter", [sl.platform.x, sl.platform.w >= 1000 && sl.platform.w <= 1250, game.platforms.length, game.ladders.length, game.vines.length], [700, true, 1, 1, 0]);
    fresh();
    game.spawnSegment(700, { access: "vine", bare: true });
    eq("Abschnitt: Plattform plus Liane", [game.platforms.length, game.ladders.length, game.vines.length], [1, 0, 1]);

    // Review Focus 1: Aufstieg bei Hoechsttempo, danach noch Boden unter den Fuessen
    for (const access of ["ladder", "vine"]) {
      fresh(); game.distance = 40000;
      game.spawnSegment(CFG.W, { access, bare: true });
      for (let i = 0; i < 300 && !game.player.climbing; i++) {
        if (access === "ladder") Input.jump = game.player.onGround && !!game.ladders[0] && game.ladders[0].x < game.player.x + 25; // erst wenn er wirklich vor der Leiter steht, sonst springt er darüber // Leiter: erst druecken, wenn man davor steht
        else Input.jump = game.player.onGround && game.vines[0].x < game.player.x + 80; // Liane: kurz vorher abspringen
        game.step(0.016);
      }
      Input.jump = false;
      const started = !!game.player.climbing;
      steps(40);
      const up = [game.player.onGround, game.player.feet];
      steps(30);
      eq("Aufstieg bei Hoechsttempo bleibt oben: " + access, [started, up, game.player.onGround, game.player.feet], [true, [true, CFG.CANOPY_Y], true, CFG.CANOPY_Y]);
    }

    // Spawner im Dauerlauf
    game.start(); game.hearts = 999; game.distance = 500;
    steps(3000);
    eq("Spawner erzeugt Abschnitte im Dauerlauf", game.platformsSeen >= 1, true);

    // Spinne: hängt am Faden, tiefster Punkt = Kopfhöhe (trifft Stehende, nicht Duckende)
    const lowestSpider = (floorY) => { const s = new Spider(game.player.x + 4, floorY); s.t = (3 * Math.PI) / 2 / 2.2; return s; };
    const hurtBy = (enemy, duck, onCanopy) => {
      fresh(); game.hearts = 3;
      if (onCanopy) Object.assign(game.player, { feet: CFG.CANOPY_Y, onGround: true });
      game.platforms = onCanopy ? [new Platform(0, 640)] : [];
      game.enemies = [enemy]; Input.duck = duck; steps(1); Input.duck = false;
      return game.hearts < 3;
    };
    eq("Spinne unten trifft Stehende", hurtBy(lowestSpider(CFG.GROUND_Y), false, false), true);
    eq("Spinne unten verfehlt Duckende", hurtBy(lowestSpider(CFG.GROUND_Y), true, false), false);
    eq("Spinne in der Baumkrone trifft Stehende", hurtBy(lowestSpider(CFG.CANOPY_Y), false, true), true);
    eq("Spinne in der Baumkrone verfehlt Duckende", hurtBy(lowestSpider(CFG.CANOPY_Y), true, true), false);

    // Affe und Projektile
    fresh();
    const plat = new Platform(300, 500); game.platforms = [plat];
    const monkey = new Monkey(plat, 100); monkey.cd = 0; game.enemies = [monkey];
    steps(1);
    eq("Affe wirft Kokosnuss", [game.projectiles.length, game.projectiles[0] && game.projectiles[0].kind, game.projectiles[0] && game.projectiles[0].vx < 0], [1, "coconut", true]);

    fresh(); game.hearts = 3;
    const pb = game.player.hitbox();
    game.projectiles = [new Projectile(pb.x + 2, pb.y + 2, 0, 0, 0, "coconut")];
    steps(1);
    eq("Kokosnuss trifft Spieler", [game.hearts, game.projectiles.length], [2, 0]);

    fresh();
    game.projectiles = [new Projectile(300, 200, 0, 0, 0, "coconut")];
    game.bullets = [new Bullet(292, 200, { x: 1, y: 0 })]; // fliegt im selben Schritt noch ~9 px in die Kokosnuss hinein
    steps(1);
    eq("Schuss zerstoert Kokosnuss ohne Abschuss", [game.projectiles.length, game.kills], [0, 0]);

    fresh();
    game.projectiles = [new Projectile(500, 100, 0, 0, 0, "coconut")]; game.player.feet = CFG.GROUND_Y;
    for (let i = 0; i < 5; i++) game.step(0.05); // Ruckler (dt 0.05) erzeugt nichts aus dem Nichts
    eq("Projektil bei Ruckler bleibt vorhersehbar", [game.projectiles.length, game.hearts], [1, 999]);

    // Gegnerauswahl
    const kinds = (d, v) => pickEnemyType(d, () => v);
    eq("Auswahl: am Anfang nur Schlange oder Fledermaus", ["snake", "bat"].includes(kinds(0, 0.5)) && ["snake", "bat"].includes(kinds(0, 0.1)), true);
    eq("Auswahl: Spinne ab 900", [kinds(899, 0.1), kinds(900, 0.1)].map((k) => k === "spider"), [false, true]);
    eq("Auswahl: Soldat ab 2500", [kinds(2499, 0.1), kinds(2500, 0.1)].map((k) => k === "soldier"), [false, true]);
    eq("Auswahl: dazwischen normal", kinds(2500, 0.5), "snake");

    // Gegnerischer Soldat
    fresh();
    const s1 = new EnemySoldier(450); s1.shootCd = 0; game.enemies = [s1]; steps(1);
    eq("Soldat schiesst im Bild", game.projectiles.some((p) => p.kind === "bullet" && p.vx < 0), true);

    fresh();
    const s2 = new EnemySoldier(CFG.W + 100); s2.shootCd = 0; game.enemies = [s2]; steps(1);
    eq("Soldat schiesst nicht ausserhalb des Bildes", game.projectiles.length, 0);

    fresh();
    const s3 = new EnemySoldier(400); s3.shootCd = 1e9; game.enemies = [s3];
    const hb = s3.hitbox(), aim = { x: hb.x + hb.w / 2 - 3 - 9, y: hb.y + hb.h / 2 - 3 }; // 9 px: so weit fliegt die Kugel noch im selben Schritt
    game.bullets = [new Bullet(aim.x, aim.y, { x: 1, y: 0 })]; steps(1);
    const afterFirst = [s3.dead, game.kills];
    game.bullets = [new Bullet(s3.hitbox().x + s3.hitbox().w / 2 - 12, s3.hitbox().y + s3.hitbox().h / 2 - 3, { x: 1, y: 0 })]; steps(1);
    eq("Soldat braucht zwei Treffer", [afterFirst, [s3.dead, game.kills]], [[false, 0], [true, 1]]);

    fresh(); game.hearts = 3;
    const s4 = new EnemySoldier(450); s4.shootCd = 0; game.enemies = [s4];
    steps(80);
    eq("Soldatenschuss trifft den stehenden Spieler", game.hearts < 3, true);

    // Extras
    const atPlayer = (kind) => { const b = game.player.hitbox(); return new Pickup(kind, b.x, b.y + 10); };
    fresh(); game.hearts = 1; game.pickups = [atPlayer("heart")]; steps(1);
    const healed = [game.hearts, game.pickups.length];
    game.hearts = CFG.HEARTS; game.pickups = [atPlayer("heart")]; steps(1);
    eq("Herz-Extra heilt, aber nicht ueber das Maximum", [healed, game.hearts, game.pickups.length], [[2, 0], CFG.HEARTS, 0]);

    eq("Es gibt nur Herz und Granate als Extras", [...Array(60)].every(() => { game.hearts = 1; return ["heart", "grenade"].includes(game.spawnPickup(0, 0).kind); }), true);

    fresh(); game.grenades = 0; game.throwGrenade();
    const none = game.projectiles.length;
    game.pickups = [atPlayer("grenade")]; steps(1);
    const got = game.grenades;
    game.throwGrenade();
    eq("Granate: ohne Vorrat kein Wurf, mit Vorrat ein Wurf", [none, got, game.grenades, game.projectiles.some((p) => p.kind === "grenade")], [0, 1, 0, true]);

    fresh();
    const snk = game.spawn("snake", 300), spd = game.spawn("spider", 600);
    game.projectiles = [new Projectile(320, 250, 0, 0, 0, "bullet")];
    game.explodeAt(310, 280);
    eq("Explosion trifft nur Gegner im Radius", [snk.dead, spd.dead, game.kills, game.projectiles[0].dead], [true, false, 1, true]);

    fresh(); game.grenades = 1;
    const target = game.spawn("snake", 260);
    game.throwGrenade(); steps(60);
    eq("Geworfene Granate explodiert und trifft", [target.dead, game.kills, game.projectiles.some((p) => p.kind === "grenade")], [true, 1, false]);

    // Lader erkennt die Dateinamen der neuen Gemini-Figuren
    eq("Lader kennt neue Figuren", ["monkey_0.png", "monkey_1.png", "spider_0.png", "spider_1.png", "enemy_run_0.png", "enemy_run_3.png", "bat_1.png"].map((f) => ASSET_RE.test(f)), [true, true, true, true, true, true, true]);
    eq("Lader lehnt falsche Namen ab", ["enemy_run_x.png", "monkey_0.jpg", "gorilla_0.png"].map((f) => ASSET_RE.test(f)), [false, false, false]);

    // Neustart räumt alles ab (Review Focus 4)
    fresh();
    game.platforms = [new Platform(0, 500)]; game.ladders = [new Ladder(10)]; game.vines = [new Vine(50)];
    game.player.startClimb(game.ladders[0]); game.grenades = 2;
    game.projectiles = [new Projectile(300, 100, 0, 0, 0, "coconut")]; game.pickups = [atPlayer("heart")]; game.effects = [{ x: 1, y: 1, t: 0 }];
    game.start();
    eq("Neustart raeumt Abschnitte, Extras und Klettern ab",
      [game.platforms.length, game.ladders.length, game.vines.length, game.projectiles.length, game.pickups.length, game.effects.length, game.grenades, game.player.climbing],
      [0, 0, 0, 0, 0, 0, 0, null]);

    game.state = "menu";
    return r;
  },

  // Bosse, Sprüche, Ton.
  etappe3() {
    const r = {};
    const eq = (name, actual, expected) => { r[name] = JSON.stringify(actual) === JSON.stringify(expected) ? true : actual; };
    const steps = (n, dt = 0.016) => { for (let i = 0; i < n; i++) game.step(dt); };
    const fresh = () => {
      game.start(); game.enemies = []; game.hearts = 999; game.spawnCd = game.segCd = game.pickupCd = 1e9;
      game.player.invuln = 0; Input.jump = Input.duck = Input.fire = false; game.lastSpeech = null; game.bubble = null;
    };
    // Boss steht an seinem Platz im Bild (angekommen) und greift sofort an.
    const placed = (kind, round = 0) => { fresh(); const b = new Boss(kind, round); b.arrived = true; b.x = b.homeX; b.cd = 0; game.enemies = [b]; game.boss = b; return b; };
    const shotAt = (b) => { const h = b.hitbox(); return new Bullet(h.x + h.w / 2 - 3 - 9, h.y + h.h / 2 - 3, { x: 1, y: 0 }); }; // 9 px: so weit fliegt sie noch im selben Schritt

    // Auftritt
    fresh(); game.spawnBoss("heli", 2); steps(1);
    eq("Boss erscheint und steht in der Gegnerliste", [!!game.boss, game.boss && game.boss.type, game.enemies.includes(game.boss), game.boss.final], [true, "heli", true, false]);
    for (const kind of Object.keys(BOSS_BASE_HP)) {
      fresh(); const b = new Boss(kind, 0); game.enemies = [b]; game.boss = b; steps(70); // ~1,1 s: angekommen, der erste Angriff folgt erst 1,2 s später
      eq("Boss kommt ins Bild und bleibt stehen: " + kind, [b.arrived, b.x, b.x + b.w <= CFG.W], [true, b.homeX, true]);
    }

    // Treffer
    let b = placed("gorilla"); b.cd = 99; const hp0 = b.hp; game.bullets = [shotAt(b)]; steps(1);
    eq("Schuss kostet den Boss ein Leben, er lebt weiter", [b.hp, b.dead, !!game.boss, game.kills], [hp0 - 1, false, true, 0]);
    b = placed("golem"); b.cd = 99; const hp1 = b.hp; const c = b.hitbox(); game.explodeAt(c.x + c.w / 2, c.y + c.h / 2);
    eq("Granate macht 4 Schaden am Boss", [b.hp, b.dead], [hp1 - 4, false]);
    b = placed("tank"); b.cd = 99; b.x = game.player.x; game.hearts = 3; steps(1);
    eq("Boss-Beruehrung verletzt den Spieler, der Boss lebt", [game.hearts, b.dead], [2, false]);

    // Besiegt
    b = placed("heli"); b.cd = 99; b.hp = 1; game.bullets = [shotAt(b)]; steps(1);
    eq("Boss besiegt: weg, Abschuss gezaehlt, Spiel laeuft weiter", [game.boss, game.kills, game.enemies.length, game.state], [null, 1, 0, "playing"]);
    fresh(); game.spawnBoss("general", 4);
    eq("General bringt zwei Leibwaechter", [game.boss.type, game.enemies.filter((e) => e.type === "soldier").length], ["general", 2]);

    // Angriffe
    b = placed("gorilla"); steps(1);
    eq("Gorilla greift an: ein Fass entsteht", game.projectiles.some((p) => p.kind === "barrel"), true);
    b = placed("gorilla"); b.cd = 99; b.throwBarrel(game, false); steps(1);
    const barrel = game.projectiles.find((p) => p.kind === "barrel");
    const startY = barrel && barrel.y;
    steps(70); // Bogen, Aufprall, Hüpfer, dann rollt es
    eq("Gorilla wirft ein Fass aus den Haenden, es landet, huepft und rollt", [!!barrel, startY < CFG.GROUND_Y - 40, barrel.vx < 0, barrel.dead, barrel.y + barrel.h, barrel.g], [true, true, true, false, CFG.GROUND_Y, 0]);
    // Hohes Fass: kommt auf Kopfhoehe an, Ducken hilft
    b = placed("gorilla"); b.cd = 99; game.projectiles = []; game.hearts = 99;
    b.throwBarrel(game, true);
    const hb = game.projectiles[0], stand = { x: game.player.x + 10, y: game.player.feet - 56 + 4, w: 20, h: 56 - 6 }, crouch = { x: game.player.x + 10, y: game.player.feet - 44 + 4, w: 20, h: 44 - 6 };
    let hitStand = false, hitCrouch = false;
    for (let i = 0; i < 200 && !hb.dead; i++) { hb.update(1 / 60); const r2 = hb.hitbox(); hitStand = hitStand || rectsOverlap(r2, stand); hitCrouch = hitCrouch || rectsOverlap(r2, crouch); }
    eq("Hohes Fass trifft den Stehenden, aber nicht den Geduckten", [hitStand, hitCrouch], [true, false]);
    b = placed("tank"); steps(1);
    eq("Panzer schiesst eine Granate nach links", game.projectiles.some((p) => p.kind === "shell" && p.vx < 0), true);
    b = placed("golem"); steps(1);
    eq("Golem wirft einen Stein", game.projectiles.some((p) => p.kind === "rock" && p.vx < 0), true);
    const bulletsSeen = (n) => { const seen = new Set(); for (let i = 0; i < n; i++) { game.step(0.05); game.hearts = 99; game.projectiles.forEach((q) => { if (q.kind === "bullet") seen.add(q); }); } return seen.size; };
    b = placed("heli");
    eq("Hubschrauber feuert eine Salve (1 bis 3 Schuesse)", bulletsSeen(25) >= 1, true);
    b = placed("general"); b.cd = 0;
    eq("General feuert eine Salve (2 bis 3 Schuesse)", bulletsSeen(25) >= 2, true);
    b = placed("croc"); steps(1); b.cd = 99; let minX = b.x; for (let i = 0; i < 160; i++) { game.step(0.016); minX = Math.min(minX, b.x); }
    eq("Krokodil rennt los und kommt zurueck", [minX < b.homeX - 300, b.x > b.homeX - 100], [true, true]);
    b = placed("croc", 0); const crocMin = (() => { let m = 1e9; for (let i = 0; i < 160; i++) { game.step(0.016); m = Math.min(m, b.hitbox().x - (game.player.hitbox().x + game.player.hitbox().w)); } return m; })();
    eq("Krokodil laeuft bis in den Spieler hinein", crocMin < 0, true);
    eq("Staerkere Bosse: mehr Leben, schnellere Angriffe", [new Boss("heli", 0).hp < new Boss("heli", 5).hp, new Boss("heli", 5).rate < new Boss("heli", 0).rate], [true, true]);

    // Sprüche
    fresh();
    eq("Spruch: erster wird gesagt, zweiter sofort danach nicht", [game.say("Hooah!"), game.say("Roger that!"), game.bubble.text], [true, false, "Hooah!"]);
    game.time += 8;
    eq("Spruch: nach 8 s wieder", [game.say("Move out!"), game.bubble.text], [true, "Move out!"]);
    fresh(); game.hurt();
    eq("Treffer loest einen Spruch aus", game.bubble && game.bubble.text, "Taking fire!");
    fresh(); for (let i = 0; i < 5; i++) game.registerKill();
    eq("Fuenf Abschuesse in 10 s: Serien-Spruch", [game.bubble && game.bubble.text, game.kills], ["Hooah!", 5]);
    fresh(); game.say("Test"); steps(200);
    eq("Sprechblase verschwindet", game.bubble, null);

    // Ton: nie ein Fehler, Stumm-Schalter wird gemerkt
    const saveCtx = Sound.ctx, saveStore = Sound.store, saveMuted = Sound.muted;
    const mem = { v: null, getItem() { return this.v; }, setItem(k, x) { this.v = x; } };
    let threw = false;
    try { Sound.ctx = null; Sound.play("shoot"); Sound.ctx = {}; Sound.play("boom"); Sound.play("gibtEsNicht"); Sound.speak("x"); } catch (e) { threw = true; }
    Sound.ctx = saveCtx;
    eq("Ton wirft keinen Fehler (ohne oder mit kaputtem Audio)", threw, false);
    Sound.store = mem; Sound.muted = false;
    const m1 = Sound.toggleMute(), v1 = mem.v, m2 = Sound.toggleMute();
    Sound.init(mem); const loaded = Sound.muted;
    eq("Stumm-Schalter schaltet und speichert", [m1, v1, m2, mem.v, loaded], [true, "1", false, "0", false]);
    Sound.store = saveStore; Sound.muted = saveMuted;

    // Neustart
    placed("golem"); game.start();
    eq("Neustart raeumt den Boss ab", game.boss, null);

    game.state = "menu";
    return r;
  },

  // Level-Modus mit festen Level, Bossen, Bestzeiten und Menue-Tasten.
  etappe4() {
    const r = {};
    const eq = (name, actual, expected) => { r[name] = JSON.stringify(actual) === JSON.stringify(expected) ? true : actual; };
    const steps = (n, dt = 0.016) => { for (let i = 0; i < n; i++) game.step(dt); };
    const mem = { d: {}, getItem(k) { return this.d[k] ?? null; }, setItem(k, x) { this.d[k] = String(x); } };
    const saved = game.store;
    const lvl = (i = 0) => { game.store = mem; game.start("level", i); game.hearts = 999; Input.jump = Input.duck = Input.fire = false; game.lastSpeech = null; };
    const bossIdx = (n) => game.events.map((e, i) => [e, i]).filter(([e]) => e.type === "boss")[n][1];
    const jumpTo = (n) => { const i = bossIdx(n); game.eventIdx = i; game.levelPos = game.events[i].at - 1; steps(3); };
    const kill = () => { const b = game.boss; b.arrived = true; b.x = b.homeX; b.cd = 99; const h = b.hitbox(); b.hp = 1; game.bullets = [new Bullet(h.x + h.w / 2 - 12, h.y + h.h / 2 - 3, { x: 1, y: 0 })]; steps(1); };

    // Endlos hat keine Bosse mehr
    game.store = null; game.start(); game.hearts = 999; game.spawnCd = game.segCd = game.pickupCd = 1e9; game.distance = 90000; steps(300);
    eq("Endlos: auch bei weiter Strecke kein Boss", [game.boss, game.enemies.some((e) => e.isBoss)], [null, false]);

    // Start
    lvl(0);
    eq("Level 1 startet im Level-Modus", [game.mode, game.level.name, game.state, game.events.length > 20, game.levelTime], ["level", LEVELS[0].name, "playing", true, 0]);
    const d0 = game.distance; steps(60);
    eq("Level: festes Tempo", Math.abs(game.distance - d0 - LEVELS[0].speed * 60 * 0.016) < 0.01, true);
    eq("Level: Uhr laeuft", Math.abs(game.levelTime - 60 * 0.016) < 0.001, true);
    game.state = "paused"; steps(60);
    eq("Pause haelt die Uhr an", Math.abs(game.levelTime - 60 * 0.016) < 0.001, true);
    game.state = "playing";

    // Gleiche Gegner in gleicher Reihenfolge
    const seq = () => { lvl(0); const known = new Set(), seen = []; for (let i = 0; i < 2500; i++) { game.step(0.016); for (const e of game.enemies) if (!known.has(e)) { known.add(e); seen.push(e.type); } } return seen.join(","); };
    const s1 = seq(), s2 = seq();
    eq("Level: zweimal gespielt, gleiche Gegner in gleicher Reihenfolge", [s1 === s2, s1.length > 20], [true, true]);

    // Bosse im Level
    lvl(0); jumpTo(0);
    eq("Mini-Boss erscheint an seiner Stelle", [game.boss && game.boss.type, game.boss && game.boss.final], ["heli", false]);
    const p0 = game.levelPos; steps(120);
    eq("Solange ein Boss lebt: Strecke steht, keine neuen Gegner", [game.levelPos === p0, game.enemies.filter((e) => !e.isBoss).length], [true, 0]);
    kill();
    eq("Mini-Boss besiegt: Level geht weiter", [game.boss, game.state], [null, "playing"]);
    steps(30);
    eq("Danach laeuft die Strecke wieder", game.levelPos > p0, true);
    jumpTo(1);
    eq("End-Boss erscheint am Ende", [game.boss && game.boss.type, game.boss && game.boss.final], ["gorilla", true]);

    // Level geschafft, Bestzeit
    const near = (a, b) => Math.abs(a - b) < 0.05; // ein Schritt (0,016 s) laeuft beim Besiegen noch mit
    const win = (secs) => { lvl(0); jumpTo(1); game.levelTime = secs; kill(); };
    mem.d = {}; win(80);
    eq("Level geschafft: Zustand, Zeit, erste Bestzeit", [game.state, near(game.levelTime, 80), near(loadBest(mem, 0), 80), game.newRecord], ["levelclear", true, true, true]);
    win(95);
    eq("Langsamer: Bestzeit bleibt", [near(loadBest(mem, 0), 80), game.newRecord], [true, false]);
    win(70);
    eq("Schneller: neue Bestzeit", [near(loadBest(mem, 0), 70), game.newRecord], [true, true]);
    const t70 = game.levelTime; steps(30);
    eq("Nach dem Ende steht die Uhr", game.levelTime, t70);

    // Scheitern: von vorn
    lvl(0); steps(100); game.hearts = 1; game.hurt();
    eq("Level: alle Herzen weg -> gescheitert, keine Punkte-Highscore", [game.state, game.level !== null], ["gameover", true]);
    game.start(game.mode, game.levelIndex);
    eq("Neuer Versuch beginnt von vorn", [game.state, game.levelTime, game.eventIdx, game.levelPos, game.distance], ["playing", 0, 0, 0, 0]);

    // Leitern muessen greifbar sein
    lvl(0); game.platforms = [new Platform(60, 900)]; game.ladders = [new Ladder(game.player.hitbox().x + game.player.hitbox().w + 12)]; Input.jump = true; steps(1); Input.jump = false;
    eq("Leiter: Greifbereich ist breiter als die Leiter", !!game.player.climbing, true);
    lvl(0); game.platforms = [new Platform(60, 900)]; const lad2 = new Ladder(game.player.x + 8); game.ladders = [lad2];
    game.player.onGround = false; game.player.feet = 250; game.player.vy = 50; Input.jump = false; steps(1); Input.jump = true; steps(1); Input.jump = false;
    eq("Leiter: auch in der Luft per neu gedrueckter Sprungtaste greifbar", game.player.climbing === lad2, true);
    lvl(0); game.player.onGround = false; game.player.feet = 250; game.player.vy = 50; game.ladders = [new Ladder(game.player.x + 8)]; Input.jump = true; steps(1);
    eq("Leiter: gehaltene Sprungtaste greift in der Luft nicht (nur neu druecken)", game.player.climbing, null); Input.jump = false;
    const ladderRuns = [0, 1, 2].map((li) => { // Bot drueckt, sobald die Leiter im Greifbereich ist: jede Leiter bis zum Mini-Boss muss klappen
      lvl(li); const seen = new Set(); let got = 0;
      for (let i = 0; i < 12000 && !game.boss; i++) {
        game.ladders.forEach((l) => seen.add(l));
        const b = game.player.hitbox(), l = game.ladders.find((q) => !q.used && rectsOverlap(b, q.grab()));
        Input.jump = !!l; Input.fire = false; game.step(0.016);
      }
      Input.jump = false;
      return [seen.size > 0, [...seen].filter((l) => l.used).length >= seen.size - 1]; // die letzte darf noch im Anflug sein
    });
    eq("Alle Leitern in allen Leveln sind hochkletterbar", ladderRuns, [[true, true], [true, true], [true, true]]);

    // Boss-Schuesse kommen unregelmaessig
    lvl(0); game.spawnBoss("heli", 2); game.boss.arrived = true; game.boss.x = game.boss.homeX; game.player.invuln = 1e9;
    const shotAt = []; let known = new Set();
    for (let i = 0; i < 3500; i++) { game.step(0.016); for (const p of game.projectiles) if (!known.has(p)) { known.add(p); shotAt.push(game.levelTime); } game.projectiles = []; }
    const gaps = shotAt.slice(1).map((t, i) => Math.round((t - shotAt[i]) * 20)); // in 0,05-s-Stufen
    eq("Hubschrauber schiesst unregelmaessig", [shotAt.length > 12, new Set(gaps).size > 6], [true, true]);

    // Tasten: Menue, Neustart-Sperre, Esc
    const key = (k) => { dispatchEvent(new KeyboardEvent("keydown", { key: k })); dispatchEvent(new KeyboardEvent("keyup", { key: k })); }; // keyup, sonst bleibt die Taste fuer die Eingabe gedrueckt
    game.store = mem; game.toMenu("levels"); key("2");
    eq("Levelwahl: Taste 2 startet Level 2", [game.mode, game.levelIndex, game.state], ["level", 1, "playing"]);
    game.toMenu("endless"); key(" ");
    eq("Endlos-Seite: Leertaste startet Endlos", [game.mode, game.state], ["endless", "playing"]);
    game.toMenu("levels"); key("9");
    eq("Levelwahl: nicht vorhandenes Level macht nichts", game.state, "menu");

    // Startseiten: Hauptseite -> Endlos oder Level, Tastatur und Maus
    game.toMenu("home");
    eq("Hauptseite ist die erste Seite (zwei Karten, Soldat, Einstellungen)", [game.state, Menu.screen, Menu.rects().length], ["menu", "home", 4]);
    key("ArrowRight"); key(" ");
    eq("Hauptseite: Pfeil rechts + Leertaste oeffnet die Levelwahl", Menu.screen, "levels");
    key("ArrowRight"); key("Enter");
    eq("Levelwahl: Pfeil rechts + Enter startet Level 2", [game.mode, game.levelIndex], ["level", 1]);
    game.toMenu("home"); key("ArrowLeft"); key(" "); key("Escape");
    eq("Endlos-Seite: Esc zurueck zur Hauptseite", Menu.screen, "home");
    const canvasEl = document.getElementById("screen");
    const click = (x, y) => { const b = canvasEl.getBoundingClientRect(); canvasEl.dispatchEvent(new MouseEvent("click", { clientX: b.left + (x * b.width) / CFG.W, clientY: b.top + (y * b.height) / CFG.H, bubbles: true })); };
    const mid = (id) => { const r = Menu.rects().find((q) => q.id === id); return [r.x + r.w / 2, r.y + r.h / 2]; };
    game.toMenu("home"); click(...mid("levels"));
    eq("Klick auf die Level-Karte oeffnet die Levelwahl", Menu.screen, "levels");
    click(...mid("back"));
    eq("Klick auf Zurueck", Menu.screen, "home");
    click(...mid("endless")); click(...mid("start"));
    eq("Klick auf Endlos und Start startet das Spiel", [game.mode, game.state], ["endless", "playing"]);
    game.toMenu("levels"); click(...mid("l2"));
    eq("Klick auf Level 3 startet es", [game.mode, game.levelIndex, game.state], ["level", 2, "playing"]);
    game.toMenu("home"); click(5, 5);
    eq("Klick ins Leere macht nichts", [Menu.screen, game.state], ["home", "menu"]);
    game.start(); const fireBefore = Input.fire; canvasEl.dispatchEvent(new MouseEvent("mousedown", { button: 0, bubbles: true })); const fireWhilePlaying = Input.fire; Input.fire = false;
    game.toMenu("home"); canvasEl.dispatchEvent(new MouseEvent("mousedown", { button: 0, bubbles: true }));
    eq("Klick im Menue loest keinen Schuss aus", [fireBefore, fireWhilePlaying, Input.fire], [false, true, false]);
    game.toMenu("home"); Menu.draw === undefined; game.draw(); game.toMenu("endless"); game.draw(); game.toMenu("levels"); game.draw();
    eq("Alle drei Seiten lassen sich zeichnen", true, true);
    game.start("level", 0); game.hearts = 1; game.hurt(); key(" ");
    eq("Game Over: Leertaste sofort danach wird ignoriert", game.state, "gameover");
    game.time += 1; key(" ");
    eq("Game Over: nach der Sperre Neustart im selben Level", [game.state, game.mode, game.levelIndex], ["playing", "level", 0]);
    game.start("level", 1); game.state = "paused"; key("Escape");
    eq("Pause im Level: Esc fuehrt in die Levelwahl, Spiel aufgeraeumt", [game.state, Menu.screen, Menu.sel, game.enemies.length], ["menu", "levels", 1, 0]);
    game.start(); game.state = "paused"; key("Escape");
    eq("Pause im Endlos-Modus: Esc fuehrt zur Endlos-Seite", [game.state, Menu.screen], ["menu", "endless"]);

    game.store = saved; game.state = "menu";
    return r;
  },

  // Soldaten-Skins: Auswahl, Freischaltung, Einfärben.
  skins() {
    const r = {};
    const eq = (name, actual, expected) => { r[name] = JSON.stringify(actual) === JSON.stringify(expected) ? true : actual; };
    const mem = { d: {}, getItem(k) { return this.d[k] ?? null; }, setItem(k, x) { this.d[k] = String(x); } };
    const saved = [game.store, game.highscore, Skin.index];
    const key = (k) => { dispatchEvent(new KeyboardEvent("keydown", { key: k })); dispatchEvent(new KeyboardEvent("keyup", { key: k })); }; // keyup, sonst bleibt die Taste fuer die Eingabe gedrueckt
    const canvasEl = document.getElementById("screen");
    const click = (x, y) => { const b = canvasEl.getBoundingClientRect(); canvasEl.dispatchEvent(new MouseEvent("click", { clientX: b.left + (x * b.width) / CFG.W, clientY: b.top + (y * b.height) / CFG.H, bubbles: true })); };
    const mid = (id) => { const q = Menu.rects().find((o) => o.id === id); return [q.x + q.w / 2, q.y + q.h / 2]; };
    game.store = mem; game.highscore = 1200; Skin.index = 0;

    game.toMenu("home"); key("s");
    eq("Hauptseite: Taste S oeffnet die Soldatenwahl", Menu.screen, "skins");
    key("2");
    eq("Taste 2 waehlt Wueste und speichert", [Skin.index, mem.d["jungleTrooper.skin"]], [1, "1"]);
    key("4");
    eq("Gesperrter Soldat (Rekord 2500) laesst sich nicht waehlen", [Skin.index, mem.d["jungleTrooper.skin"]], [1, "1"]);
    key("ArrowRight"); key("ArrowRight"); key("Enter");
    eq("Pfeiltasten + Enter waehlen Schnee (Rekord 1000)", Skin.index, 2);
    click(...mid("skin0"));
    eq("Klick auf die Karte waehlt Dschungel", Skin.index, 0);
    click(...mid("skin3"));
    eq("Klick auf gesperrte Karte macht nichts", Skin.index, 0);
    click(...mid("back"));
    eq("Zurueck-Knopf", Menu.screen, "home");
    click(...mid("skins"));
    eq("Klick auf den Soldat-Knopf oeffnet die Wahl", Menu.screen, "skins");
    key("Escape");
    eq("Esc: zurueck zur Hauptseite", Menu.screen, "home");

    const file = (spr) => spr && spr.canvas.src ? spr.canvas.src.split("/").pop() : null;
    for (const i of [1, 2, 3]) {
      Skin.index = i; game.player.reset();
      const p = game.player, got = [file(p.sprite())];
      p.onGround = false; got.push(file(p.sprite()));
      p.onGround = true; p.ducking = true; got.push(file(p.sprite()));
      p.ducking = false; p.climbing = {}; got.push(file(p.sprite()));
      eq("Soldat " + i + " nutzt seine eigenen Bilder (Lauf, Sprung, Ducken, Klettern)", got, ["run_0", "jump", "duck", "climb_0"].map((f) => "skin" + i + "_" + f + ".png"));
    }
    const keep = SPRITES.skins[1].jump; SPRITES.skins[1].jump = null;
    eq("Unvollstaendig geladener Satz faellt auf Dschungel zurueck", soldierSet(1) === SPRITES.soldier, true);
    SPRITES.skins[1].jump = keep; game.player.reset(); Skin.index = 0;
    for (const scr of ["home", "skins", "endless", "levels"]) { game.toMenu(scr); game.draw(); }
    eq("Alle vier Menueseiten lassen sich zeichnen", true, true);

    game.store = mem; game.highscore = 250; game.start(); game.score = 400; game.gameOver();
    eq("Game Over: neuer Rekord schaltet Wueste frei und meldet es", [game.newSkin, game.highscore], ["WÜSTE", 400]);
    game.start(); game.score = 450; game.gameOver();
    eq("Kein weiterer Soldat: keine Meldung", game.newSkin, null);
    game.draw();

    [game.store, game.highscore, Skin.index] = saved; game.toMenu("home");
    return r;
  },

  // Nur mit ?touch=1 in der Adresse: Knöpfe und Fingerbedienung.
  touch() {
    const r = {};
    const eq = (name, actual, expected) => { r[name] = JSON.stringify(actual) === JSON.stringify(expected) ? true : actual; };
    const pe = (el, type, o = {}) => el.dispatchEvent(new PointerEvent(type, { pointerType: "touch", pointerId: 7, bubbles: true, clientX: 300, clientY: 200, ...o }));
    const b = TouchUI.buttons, canvasEl = document.getElementById("screen");
    eq("Touch-Knoepfe sind aufgebaut", Object.keys(b).sort(), ["duck", "grenade", "jump", "menu", "pause"]);
    game.toMenu("home"); game.draw();
    eq("Im Menue keine Knoepfe sichtbar", Object.values(b).every((x) => x.style.display === "none"), true);
    game.store = null; game.start(); game.hearts = 99; game.draw();
    eq("Im Spiel: Springen, Ducken, Granate, Pause sichtbar, Menue nicht", ["jump", "duck", "grenade", "pause", "menu"].map((k) => b[k].style.display), ["block", "block", "block", "block", "none"]);
    pe(b.jump, "pointerdown");
    eq("Springen-Knopf gedrueckt", Input.jump, true); pe(b.jump, "pointerup");
    eq("Springen-Knopf losgelassen", Input.jump, false);
    pe(b.duck, "pointerdown"); const duckOn = Input.duck; pe(b.duck, "pointerup");
    eq("Ducken-Knopf", [duckOn, Input.duck], [true, false]);
    game.grenades = 1; pe(b.grenade, "pointerdown");
    eq("Granate-Knopf wirft", [game.grenades, game.projectiles.some((p) => p.kind === "grenade")], [0, true]);
    pe(canvasEl, "pointerdown", { clientX: 400, clientY: 150 });
    eq("Tippen aufs Spielfeld schiesst und zielt", [Input.fire, !!Input.aim], [true, true]); pe(canvasEl, "pointerup");
    eq("Finger weg: Schuss aus", Input.fire, false);
    pe(b.pause, "pointerdown"); game.draw();
    eq("Pause-Knopf: pausiert, Menue-Knopf erscheint", [game.state, b.menu.style.display, b.jump.style.display], ["paused", "block", "none"]);
    pe(b.menu, "pointerdown");
    eq("Menue-Knopf fuehrt ins Menue", [game.state, Menu.screen], ["menu", "endless"]);
    game.start(); game.hearts = 1; game.hurt(); game.time += 1; canvasEl.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    eq("Tippen nach Game Over startet neu", game.state, "playing");
    game.state = "paused"; canvasEl.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    eq("Tippen in der Pause setzt fort", game.state, "playing");
    const rc = (k) => b[k].getBoundingClientRect();
    game.start(); game.hearts = 99; game.draw();
    eq("Springen links, Ducken rechts", [rc("jump").right < innerWidth / 2, rc("duck").left > innerWidth / 2], [true, true]);
    eq("Granate links ueber Springen", [rc("grenade").right < innerWidth / 2, rc("grenade").bottom <= rc("jump").top], [true, true]);
    const cr = canvasEl.getBoundingClientRect();
    eq("Bild fuellt den ganzen Bildschirm (Fenster quer oeffnen)", [Math.abs(cr.width - innerWidth) < 4, Math.abs(cr.height - innerHeight) < 4], [true, true]);
    eq("Knoepfe klein", ["jump", "duck", "grenade"].map((k) => Math.round(rc(k).width / innerHeight * 100)), [21, 21, 17]);
    const half = (cr.left + game.player.x * cr.width / CFG.W) / 2, mid = (k) => (rc(k).left + rc(k).right) / 2;
    eq("Sprung und Granate mittig zwischen Bildrand und Soldat", [Math.abs(mid("jump") - half) < 3, Math.abs(mid("grenade") - half) < 3], [true, true]);
    eq("Sprung-Knopf bleibt links vom Soldaten", rc("jump").right <= cr.left + game.player.x * cr.width / CFG.W, true);
    const realCtx = Sound.ctx; let resumed = 0;
    Sound.ctx = { state: "interrupted", resume() { resumed++; } };
    Sound.unlock();
    Sound.ctx = realCtx;
    eq("Ton wird auch nach einer iOS-Unterbrechung wieder gestartet", resumed, 1);
    eq("Soldat steht am Handy 10 % weiter rechts", game.player.x, 80 + Math.round(CFG.W * 0.1));
    const ps = getComputedStyle(b.pause);
    eq("Pause sieht aus wie der Soldat-Knopf", [ps.backgroundColor, ps.borderTopColor, ps.borderRadius, b.pause.textContent], ["rgb(42, 90, 46)", "rgb(111, 154, 120)", "0px", "PAUSE"]);
    eq("Pause oben rechts", [rc("pause").top < 0.15 * innerHeight, innerWidth - rc("pause").right < 0.15 * innerWidth], [true, true]);
    game.toMenu("home"); game.draw();
    const sr = Menu.rects().find((x) => x.id === "settings"), k = cr.width / CFG.W;
    canvasEl.dispatchEvent(new MouseEvent("click", { bubbles: true, clientX: cr.left + (Menu.offset() + sr.x + sr.w / 2) * k, clientY: cr.top + (sr.y + sr.h / 2) * k }));
    eq("Menue ist mittig, Antippen trifft die Knoepfe", [Menu.offset() > 0, Menu.screen], [true, "settings"]);
    game.start(); game.hearts = 99; game.draw();
    eq("Knoepfe grau", getComputedStyle(b.jump).backgroundColor, "rgba(140, 140, 140, 0.35)");
    pe(b.jump, "pointerdown"); pe(b.jump, "pointerup"); game.step(1 / 60);
    eq("Ganz kurzer Tipp zwischen zwei Bildern springt", [game.player.onGround, game.player.vy < 0], [false, true]);
    game.start(); game.hearts = 99; game.spawnCd = 99;
    game.player.onGround = false; game.player.feet = CFG.GROUND_Y - 8; game.player.vy = 150;
    pe(b.jump, "pointerdown"); pe(b.jump, "pointerup");
    let again = false;
    for (let i = 0; i < 12; i++) { game.step(1 / 60); if (game.player.vy < 0) again = true; }
    eq("Tipp kurz vor dem Landen springt beim Landen", again, true);
    game.start(); game.hearts = 99; game.spawnCd = 99;
    game.player.onGround = false; game.player.feet = 120; game.player.vy = 0;
    pe(b.jump, "pointerdown"); pe(b.jump, "pointerup");
    again = false;
    for (let i = 0; i < 90; i++) { game.step(1 / 60); if (game.player.vy < 0) again = true; }
    eq("Tipp weit vor dem Landen verfaellt", again, false);
    const mem = { d: {}, getItem(k) { return this.d[k] ?? null; }, setItem(k, v) { this.d[k] = v; } };
    const keep = [Sound.store, Sound.fx, Sound.voice, Sound.music, Sound.muted, Sound.track];
    Sound.store = mem; Sound.fx = Sound.voice = false; Sound.music = true;
    game.toMenu("home"); game.draw();
    const gear = Menu.rects().find((x) => x.id === "settings");
    eq("Einstellungen oben links", [!!gear && gear.x < 40, !!gear && gear.y < 40], [true, true]);
    Menu.activate("settings"); game.draw();
    eq("Einstellungen oeffnen sich", Menu.screen, "settings");
    Menu.activate("fx");
    eq("Soundeffekte an, gespeichert", [Sound.fx, mem.d["jungleTrooper.fx"]], [true, "1"]);
    Menu.activate("voice"); Menu.activate("voice");
    eq("Stimmen an und wieder aus", [Sound.voice, mem.d["jungleTrooper.voice"]], [false, "0"]);
    Menu.activate("music");
    eq("Musik aus, gespeichert", [Sound.music, mem.d["jungleTrooper.music"]], [false, "0"]);
    Sound.init(mem);
    eq("Gespeicherte Einstellungen werden geladen, Musik ohne Eintrag ist an", [Sound.fx, Sound.voice, Sound.music, (Sound.init({ getItem: () => null }), Sound.music)], [true, false, false, true]);
    Sound.store = mem; Sound.track = 0;
    Menu.activate("track");
    eq("Lied wechseln: naechstes Lied, gespeichert, Musik geht an", [Sound.track, mem.d["jungleTrooper.track"], Sound.music], [1, "1", true]);
    for (let i = 1; i < TRACKS.length; i++) Menu.activate("track");
    eq("Nach dem letzten Lied kommt wieder das erste", Sound.track, 0);
    eq("Gespeichertes Lied wird geladen, Unsinn ergibt das erste", ["2", "99", "abc"].map((v) => (Sound.init({ getItem: () => v }), Sound.track)), [2, 0, 0]);
    eq("Vier Lieder, Melodie und Bass passen zusammen", [TRACKS.length, TRACKS.every((t) => t.melody.length === t.bass.length * 8)], [4, true]);
    Menu.activate("back");
    eq("Zurueck zur Hauptseite", Menu.screen, "home");
    [Sound.store, Sound.fx, Sound.voice, Sound.music, Sound.muted, Sound.track] = keep;
    game.toMenu("home"); game.draw();
    return r;
  },

  // Game Over, Highscore und Neustart. Räumt den Speicher-Eintrag am Ende wieder auf.
  highscore() {
    const r = {};
    const eq = (name, actual, expected) => { r[name] = JSON.stringify(actual) === JSON.stringify(expected) ? true : actual; };
    const KEY = "jungleTrooper.highscore";
    const saved = localStorage.getItem(KEY);
    localStorage.removeItem(KEY);

    game.store = localStorage;
    game.start();
    game.distance = 5000; game.kills = 2;                         // 500 + 50 = 550
    game.hearts = 1; game.spawn("snake", 70); game.step(0.016);
    eq("Game Over speichert Highscore", [game.state, localStorage.getItem(KEY)], ["gameover", "550"]);
    eq("neuer Rekord erkannt", game.newRecord, true);

    game.start();
    eq("Neustart setzt alles zurueck", [game.hearts, game.score, game.distance, game.kills, game.enemies.length, game.bullets.length, game.state], [3, 0, 0, 0, 0, 0, "playing"]);
    eq("Neustart behaelt Highscore", game.highscore, 550);

    game.distance = 100; game.hearts = 1; game.spawn("snake", 70); game.step(0.016);
    eq("kleinerer Wert ueberschreibt nicht", [game.highscore, localStorage.getItem(KEY), game.newRecord], [550, "550", false]);

    localStorage.setItem(KEY, "xyz"); game.start();
    eq("kaputter Eintrag ergibt 0", game.highscore, 0);

    game.store = null; game.start();
    game.hearts = 1; game.spawn("snake", 70);
    try { game.step(0.016); eq("ohne Speicher kein Absturz", game.state, "gameover"); } catch (e) { r["ohne Speicher kein Absturz"] = e.message; }

    game.store = localStorage;
    if (saved === null) localStorage.removeItem(KEY); else localStorage.setItem(KEY, saved);
    game.state = "menu";
    return r;
  },
};
