import * as THREE from 'three';

// A few static meshes for the entire hillside, including the bulbs and their halos.
export function landscape() {
  const group = new THREE.Group();
  group.name = 'The winter wood';
  const tau = Math.PI * 2, sin = Math.sin, cos = Math.cos;
  let seed = 386;
  const random = () => ((seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296);
  const color = c => new THREE.Color(c);
  const makeBatch = () => ({ positions: [], normals: [], colors: [], indices: [] });
  const opaque = makeBatch(), lit = makeBatch(), gold = makeBatch();
  const halos = [], corners = [], haloIndices = [];

  // Bake transforms into indexed geometry so that repeated details cost no extra draw calls.
  function bake(geometry, tint, batch = opaque) {
    const { position, normal, color: colors } = geometry.attributes;
    const offset = batch.positions.length / 3;
    const c = color(tint);
    for (let i = 0; i < position.count; i++) {
      batch.positions.push(position.getX(i), position.getY(i), position.getZ(i));
      batch.normals.push(normal.getX(i), normal.getY(i), normal.getZ(i));
      if (colors) c.fromBufferAttribute(colors, i);
      batch.colors.push(c.r, c.g, c.b);
    }
    const index = geometry.getIndex();
    if (index) for (const i of index.array) batch.indices.push(i + offset);
    else for (let i = 0; i < position.count; i++) batch.indices.push(i + offset);
    geometry.dispose();
  }

  function ball(x, y, z, w, h, d, tint, batch, roll = 0) {
    bake(new THREE.SphereGeometry(1, 10, 7).scale(w, h, d).rotateZ(roll).translate(x, y, z), tint, batch);
  }

  function rings(rows, slices, vertex) {
    const p = [], col = [], ix = [];
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < slices; i++) {
        const [x, y, z, c] = vertex(j, tau * i / slices);
        p.push(x, y, z);
        col.push(c.r, c.g, c.b);
        if (j) {
          const a = (j - 1) * slices + i, b = (j - 1) * slices + ((i + 1) % slices);
          ix.push(a, b, a + slices, b, b + slices, a + slices);
        }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(ix);
    g.computeVertexNormals();
    bake(g, 0xffffff);
  }

  function glow(x, y, z, radius) {
    const base = halos.length / 3;
    for (const [u, v] of [[-1,-1],[1,-1],[1,1],[-1,1]]) {
      halos.push(x, y, z);
      corners.push(u * radius, v * radius, radius);
    }
    haloIndices.push(base, base+1, base+2, base, base+2, base+3);
  }

  // x, z, height, skirt radius. The clearing faces the camera along +Z.
  const trees = [
    [-2.16, -0.35, 1.63, .40], [-1.83, -1.10, 1.86, .43],
    [-1.27, -1.61, 2.58, .57], [-.64, -2.13, 1.32, .32],
    [ .67, -2.12, 1.54, .35], [ 1.36, -1.54, 2.29, .53],
    [1.91, -1.08, 1.39, .33], [2.14, -.30, 1.74, .42],
    [-2.22, .49, .92, .26], [2.25, .40, .77, .24]
  ];

  // Rolled snow lip with subtly blue hollows under each pine.
  const snow = color('#f5faff'), blue = color('#96b4d2');
  const terrain = [[0,-.23,1],[2.5,-.23,.95],[2.56,-.14,.67],[2.60,-.075,.33],[2.62,-.034,.17]];
  for (let i = 0; i <= 32; i++) terrain.push([2.57 * (1 - i/32), 0, 0]);
  rings(terrain.length, 108, (j, a) => {
    const [r, y, shade] = terrain[j], x = r * sin(a), z = r * cos(a);
    let shadow = shade;
    if (j >= 5) for (const [tx, tz, , w] of trees)
      shadow += .8 * Math.exp(-((x-tx)**2 + (z-tz)**2) / (1.5*w*w));
    return [x, y + (j >= 5 ? .005*sin(5*x)*cos(6*z) : 0), z, snow.clone().lerp(blue, Math.min(1, shadow))];
  });

  // Fluted branches and rolled, irregular snow caps, shaped like carved wooden toys.
  function pine(x, z, h, w, index) {
    const phase = random() * tau, n = h > 2 ? 4 : 3;
    const dark = color(['#105044','#194844','#144b40'][index%3]);
    const light = color(['#368875','#35736b','#338272'][index%3]);
    bake(new THREE.CylinderGeometry(w*.13, w*.2, h*.26, 9).translate(x, h*.12, z), '#674439');
    const step = .60 / n;
    for (let k = 0; k < n; k++) {
      const bottom = h * (.095 + k*step), r = w * (1 - .55*k/(n-1));
      const rise = (k === n-1 ? h-bottom : h*step*2.55);
      const angle = phase + k*1.2;
      const branch = dark.clone().lerp(light, .45 + k*.09);
      const powder = snow.clone().lerp(blue, .04 + .09 * (1-k/n));
      const profile = [
        [.01,.045,dark], [.84,.018,dark], [.98,.04,branch], [1,.075,branch],
        [.86,.215,branch], [.84,.175,blue], [.917,.18,powder],
        [.946,.227,powder], [.87,.301,snow], [.60,.48,snow],
        [.37,.67,snow], [.145,.91,snow], [.08,.978,snow], [0,1,snow]
      ];
      rings(profile.length, 36, (j, a) => {
        const [width, y, c] = profile[j];
        const lobe = sin(a*6 + angle), drift = cos(a*3 - phase);
        const rr = r * width * (1 + width*(.052*lobe + .027*drift));
        const dip = (.042*lobe - .027*drift) * width**3 * (j >= 5 ? 1 : .56);
        return [x + rr*sin(a), bottom + rise*(y - dip), z + rr*cos(a), c];
      });
      if (h > 1.55) for (let b = 0; b < 3; b++) {
        const a = angle + b*tau/3;
        const bx = x + r*.99*sin(a), bz = z + r*.99*cos(a), by = bottom + rise*.06;
        const rad = Math.min(.044, w*.095);
        if ((k+b+index)%3 === 0) {
          ball(bx, by, bz, rad, rad, rad, '#bd3235');
        } else {
          ball(bx, by, bz, rad*.7, rad*.7, rad*.7, '#ffe599', lit);
          glow(bx, by, bz, rad*4);
        }
      }
    }
    ball(x, .015, z+.07, w*.88, .10, w*.68, '#deedf9');
  }
  trees.forEach(([x,z,h,w], i) => pine(x,z,h,w,i));

  // A fine gold wire hangs in arcs between the taller trees.
  function strand(start, end, sag, count) {
    const point = t => new THREE.Vector3().lerpVectors(start,end,t)
      .add(new THREE.Vector3(0,-4*sag*t*(1-t), .36*t*(1-t)));
    const line = new THREE.CatmullRomCurve3(Array.from({length:15}, (_,i) => point(i/14)));
    bake(new THREE.TubeGeometry(line, 24, .008, 5, false), '#be8848', gold);
    for (let i = 1; i <= count; i++) {
      const {x,y,z} = point(i / (count+1)), r = .038 + random()*.012;
      ball(x,y-.018,z, .019,.033,.019, '#bb7d33',gold);
      ball(x,y-.064,z, r,r*1.24,r, i%3 ? '#fff2b6' : '#ffcb73',lit);
      glow(x,y-.064,z, r*5.7);
    }
  }
  const v = (x,y,z) => new THREE.Vector3(x,y,z);
  const left = v(-1.27,2.12,-1.58), right = v(1.36,1.93,-1.51);
  strand(v(-2.16,1.37,-.33),left,.29,6);
  strand(left,right,.40,11);
  strand(right,v(2.14,1.49,-.28),.31,6);

  // Snowbanks, little stones and tiny berry sprigs along the perimeter.
  for (let i = 0; i < 48; i++) {
    const a = i*tau/48, r = 2.38 + random()*.09;
    const x = r*sin(a), z = r*cos(a), size = (.08 + .13*random())*(z>1.6 ? .52 : 1);
    ball(x,-.01,z,size,size*.59,size*.82,'#eef7ff');
    if (i%4 === 0) {
      ball(x*.965,.022,z*.965,.086,.058,.07,'#859eae');
      ball(x*.965,.064,z*.965,.075,.035,.06,'#f3fbff');
    }
  }
  for (const a of [-1.12,-.86,.91,1.21]) {
    const x = 2.38*sin(a), z = 2.38*cos(a);
    for (let j=-1; j<=1; j++) {
      ball(x+j*.079,.111,z,.055,.149,.05,'#2d7161',opaque,-j*.92);
      ball(x+j*.05,.147+.045*(j===0),z+.062,.042,.042,.042,'#b62a3e');
    }
  }

  for (const [data, material] of [
    [opaque,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.87})],
    [gold,new THREE.MeshStandardMaterial({vertexColors:true,metalness:.33,roughness:.43})],
    [lit,new THREE.MeshBasicMaterial({vertexColors:true,toneMapped:false})]
  ]) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(data.positions,3));
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute(data.normals,3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(data.colors,3));
    geometry.setIndex(data.indices);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.receiveShadow = data === opaque;
    group.add(mesh);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(halos,3));
  geometry.setAttribute('corner', new THREE.Float32BufferAttribute(corners,3));
  geometry.setIndex(haloIndices);
  const halo = new THREE.Mesh(geometry,new THREE.ShaderMaterial({
    transparent:true, depthWrite:false, blending:THREE.AdditiveBlending,
    vertexShader: `
      attribute vec3 corner;
      varying vec2 uvGlow;
      void main(){
        uvGlow = corner.xy / corner.z;
        vec4 p = modelViewMatrix * vec4(position,1.);
        p.xy += corner.xy * length(modelViewMatrix[0].xyz);
        gl_Position = projectionMatrix * p;
      }`,
    fragmentShader: `
      varying vec2 uvGlow;
      void main(){
        float d = dot(uvGlow,uvGlow);
        gl_FragColor = vec4(1.,.55,.16, .62*exp(-8.*d) + .23*exp(-4.*d));
      }`
  }));
  group.add(halo);
  return group;
}
