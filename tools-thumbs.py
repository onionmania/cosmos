#!/usr/bin/env python3
"""아래 목록의 작은 그림(tex/thumbs.png) 가운데 고른 천체만, 앱과 똑같은 모형으로 다시 찍습니다.
쓰는 법: python3 tools-thumbs.py venus titan vesta ...   (playwright 와 pillow 가 필요해요)"""
import base64, io, re, subprocess, sys, time
from PIL import Image
from playwright.sync_api import sync_playwright
ids = re.findall(r"(?:\{ id:|moon\()'(\w+)'", open('data.js').read()); N = 96; sheet = Image.open('tex/thumbs.png').convert('RGBA'); assert sheet.width == N * len(ids)
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8791'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
try:
    with sync_playwright() as pw:
        b = pw.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']); p = b.new_page(viewport={'width': 500, 'height': 700}, service_workers='block')
        p.add_init_script('window.hold=true'); p.goto('http://localhost:8791/'); p.wait_for_function('window.full', timeout=120000); p.wait_for_timeout(2500)
        for i in sys.argv[1:]:
            p.evaluate(f"space.visit('{i}');for(let k=0;k<4;k++)space.frame(.8)"); p.wait_for_timeout(900)
            d = p.evaluate("""async id => { const T = await import('three'), b = space.by[id], r = window.__r ||= new T.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }); r.setSize(384, 384); r.setPixelRatio(1); r.setClearColor(0, 0);
              const u = {}; for (const k in b.u) { const v = b.u[k].value; u[k] = { value: v && v.clone && !v.isTexture ? v.clone() : v }; } u.light.value.set(-.5, .45, .74).normalize(); u.radius.value = 1; u.center.value.set(0, 0, 0); if (id === 'venus') u.veilK.value = 1;
              const m = new T.Mesh(b.mesh.geometry, new T.ShaderMaterial({ vertexShader: b.mat.vertexShader, fragmentShader: b.mat.fragmentShader, uniforms: u })), s = new T.Scene(), g = new T.Group(); m.rotation.y = b.shape || id === 'vesta' ? .5 : -Math.PI / 2 - ((b.face ?? .5) - .5) * 2 * Math.PI; g.rotation.x = .25; g.add(m); s.add(g); s.updateMatrixWorld(true);
              const B = new T.Box3().setFromObject(g, true), c = B.getCenter(new T.Vector3()), z = B.getSize(new T.Vector3()), R = Math.max(z.x, z.y) / 2 / .93, cam = new T.OrthographicCamera(-R, R, R, -R, .1, 20); cam.position.set(c.x, c.y, 8); r.render(s, cam); r.render(s, cam); return r.domElement.toDataURL().split(',')[1]; }""", i)
            k = ids.index(i); sheet.paste(Image.open(io.BytesIO(base64.b64decode(d))).convert('RGBA').resize((N, N), Image.LANCZOS), (k * N, 0)); print(i, end=' ')
    sheet.save('tex/thumbs.png', optimize=True)
finally: srv.terminate()
