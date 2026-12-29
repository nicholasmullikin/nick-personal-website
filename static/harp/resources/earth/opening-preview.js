window.drawEarthOpening = surface => (function drawOpeningSphere(surface                    , atlas                                     , openingPose                                                , cameraPose                                                 ) {
    if (!surface) return;
    const hostCanvas = surface.tagName === "CANVAS";
    const canvas = hostCanvas ? surface                      : document.createElement("canvas");
    const size = 224;
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext("2d") ;
    if (!ctx) return;
    const width = atlas.rows[0].length, height = atlas.rows.length;
    const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
    const palette = Uint8Array.from((atlas.palette          ).match(/../g) ?? [], pair => parseInt(pair, 16));
    const texels = new Uint8Array(width * height * 3);
    let offset = 0;
    for (const row of atlas.rows) {
        for (const char of row) {
            const index = 3 * alphabet.indexOf(char);
            texels[offset++] = palette[index];
            texels[offset++] = palette[index + 1];
            texels[offset++] = palette[index + 2];
        }
    }

    const params = new URLSearchParams(location.search);
    const target = cameraPose(params.get("view"))?.target;
    const radians = Math.PI / 180;
    const latitude = (target?.latitude ?? 38.5) * radians;
    const longitude = (target?.longitude ?? -98.5) * radians;
    const sinLat = Math.sin(latitude), cosLat = Math.cos(latitude);
    // Local east/north/up sun vector. The opening flight begins at sunrise.
    const now = new Date();
    const day = (now.getTime() - Date.UTC(now.getUTCFullYear(), 0, 1)) / 86400000;
    const declination = 23.44 * radians * Math.sin(2 * Math.PI * (day - 80) / 365.25);
    const sun = params.get("sun");
    const hour = Number(sun);
    const fixedSun = sun !== null && Number.isFinite(hour) && hour >= 0 && hour <= 24;
    const sunrise = -Math.acos(Math.max(-1, Math.min(1, -Math.tan(latitude) * Math.tan(declination))));
    // Fit to the first orbital shader frame before high-resolution maps arrive.
    const sky = [14, 28, 60], shift = [9, 0, -16], transmission = [.76, .61, .43], limb = [84, 112, 167];
    const frame = ctx.createImageData(size, size);
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    // Only the host of this iframe can hand over an opening flight.
    const previous = hostCanvas ? canvas : frameElement?.parentElement?.querySelector                   ("canvas[data-earth-opening]");
    let elapsed = target ? 0 : Number(previous?.dataset.flightMs) || 0;

    function paint(source                           ) {
        // The host can reserve space for navigation above the iframe.
        const w = canvas.parentElement .clientWidth || innerWidth;
        const h = canvas.parentElement .clientHeight || innerHeight;
        const { distance: d, tilt, eased, halfView } = openingPose(elapsed, w / Math.max(1, h));
        const pixels = Math.min(w, h) / (2 * halfView);
        const angle = fixedSun ? ((hour - 12) * 15 + longitude / radians + 112.15) * radians
            : sunrise * (1 - eased);
        const midday = Math.cos(declination) * Math.cos(angle);
        const lightEast = -Math.cos(declination) * Math.sin(angle);
        const lightNorth = cosLat * Math.sin(declination) - sinLat * midday;
        const lightUp = sinLat * Math.sin(declination) + cosLat * midday;
        // Project the tilted sphere's tangent ellipse. A tight canvas keeps the
        // same pixel budget as the sphere grows and its center moves downward.
        const c = Math.cos(tilt), s = Math.sin(tilt);
        const k = d * (d + 2 * c);
        const radius = Math.sqrt(k) / (k - s * s);
        const center = -(d + c) * s / (k - s * s);
        const scale = 2 * radius * pixels / (.55 * Math.min(innerWidth, innerHeight));
        canvas.style.transform = `translateY(${-center * pixels}px) scale(${scale})`;
        canvas.dataset.flightMs = String(elapsed);
        // Reuse the host's sunrise frame only for the same camera and UTC day.
        if (!target && !fixedSun && (hostCanvas || source)) {
            const pose = [elapsed, w, h, Math.floor(now.getTime() / 86400000)].join();
            if (hostCanvas) canvas.dataset.flightPose = pose;
            else if (source .dataset.flightPose === pose && source .width === size && source .height === size) {
                ctx.drawImage(source , 0, 0);
                return;
            }
        }
        for (let y = 0; y < size; y++) {
            const q = center + (1 - 2 * (y + .5) / size) * radius;
            const dot = d + c - q * s;
            // East and west pixels share the ray depth, latitude and air mass.
            for (let x = size / 2; x < size; x++) {
                const p = (2 * (x + .5) / size - 1) * radius;
                const ray2 = 1 + p * p + q * q;
                const disc = dot * dot - k * ray2;
                const right = 4 * (y * size + x), left = 4 * (y * size + size - 1 - x);
                // The discriminant falls by roughly 4 / size per pixel at the rim.
                const coverage = .5 + disc * size / 4;
                if (coverage <= 0) {
                    frame.data[right+3] = frame.data[left+3] = 0;
                    continue;
                }
                const incidence = Math.sqrt(Math.max(0, disc));
                const depth = (dot - incidence) / ray2;
                const east = p * depth;
                const north = (s + c * q) * depth - s * d;
                const up = 1 + c * d - (c - s * q) * depth;
                const delta = Math.atan2(east, up * cosLat - north * sinLat);
                const v = Math.asin(Math.max(-1, Math.min(1, up * sinLat + north * cosLat))) / Math.PI + .5;
                const ty = Math.max(0, Math.min(height - 1, v * height - .5));
                const row = Math.floor(ty), fy = ty - row;
                const next = row < height - 1 ? width * 3 : 0;
                const axial = north * lightNorth + up * lightUp;
                const rim = .70 * (1 - incidence) * (1 - incidence) + Math.max(0, .24 - 1.2 * incidence);
                for (let sign = 1; sign >= -1; sign -= 2) {
                    const pixel = sign === 1 ? right : left;
                    const u = (longitude + sign * delta) / (2 * Math.PI) + .5;
                    const tx = (u - Math.floor(u)) * width - .5;
                    const col = Math.floor(tx), fx = tx - col;
                    const a = 3 * (row * width + (col + width) % width);
                    const b = 3 * (row * width + (col + 1) % width);
                    const direct = axial + sign * east * lightEast;
                    const day = Math.min(1, Math.max(0, (direct + .11) / .27));
                    const haze = .68 + .48 * Math.max(0, direct);
                    const neutral = Math.min(1, Math.max(0, direct / .35)) * Math.min(1, incidence / .55);
                    for (let ch = 0; ch < 3; ch++) {
                        const lo = texels[a+ch] * (1-fx) + texels[b+ch] * fx;
                        const hi = texels[a+next+ch] * (1-fx) + texels[b+next+ch] * fx;
                        const color = lo * (1-fy) + hi * fy;
                        const lit = color * transmission[ch] + haze * (sky[ch] + shift[ch] * neutral);
                        frame.data[pixel+ch] = .04 * color + day * (lit + rim * (limb[ch] - lit));
                    }
                    frame.data[pixel+3] = 255 * coverage;
                }
            }
        }
        ctx.putImageData(frame, 0, 0);
    }
    if (!hostCanvas) {
        canvas.style.cssText = "display:block;width:55vmin;height:55vmin";
        surface.style.cssText += ";display:grid;place-items:center;background:black;overflow:hidden";
        surface.appendChild(canvas);
    }
    paint(previous);
    performance.mark("earth-opening-sphere");
    const backdrop = parent !== window && params.get("backdrop") === "1";
    if (backdrop) parent.postMessage({ type: "earth-background-preview" }, location.origin);
    if (target || reduced.matches) return;

    let last = performance.now();
    let frameId = 0;
    function message(event                                                 ) {
        if (event.source !== parent || event.origin !== location.origin ||
            event.data?.type !== "earth-background-active") return;
        if (!event.data.active) {
            cancelAnimationFrame(frameId);
            frameId = 0;
        } else if (!frameId) {
            last = performance.now();
            frameId = requestAnimationFrame(tick);
        }
    }
    function stop() {
        cancelAnimationFrame(frameId);
        window.removeEventListener("message", message);
        canvas.removeEventListener("flightend", stop);
    }
    function tick(now        ) {
        if (!canvas.isConnected || canvas.dataset.flightDone || reduced.matches ||
            canvas.closest('[data-earth-starting="false"]')) {
            stop();
            return;
        }
        if (document.hidden) last = now;
        if (now - last >= 65) {
            // Ease toward mid-flight if WebGL stalls. Leave the close approach
            // to the live renderer and never count time spent in another tab.
            elapsed += Math.min(now - last, 100) * Math.min(1, (2400 - elapsed) / 950);
            last = now;
            paint();
        }
        if (elapsed < 2370) frameId = requestAnimationFrame(tick);
        else {
            canvas.dataset.flightDone = "true";
            stop();
        }
    }
    if (backdrop) {
        window.addEventListener("message", message);
        canvas.addEventListener("flightend", stop);
    } else frameId = requestAnimationFrame(tick);
})(surface, {"palette":"f7f8f8f0f0f0edf0f2eeeff0ebedefe5e7e9bdbfbeb09570858e9786785f7864455a6e84525a59554f33354d634d4228393e26303e302f331b21426d253a32242e1a212c0e1a427a163c6e11356a153254102c590c295b0f27511729250c234c0c21490b1e451220250a1b3f081c4408193c08183a08163708153307143105143306122e06112b06102a04112d050e27050d25020d2c050c23040b2003091f03091c030819030718020617020515040614020614020514020513010314010210","rows":["BBBBBDEEEEEFDDDDDDBDDBBBBBBBBBDBDBDDDDDBBBBBBBBDBBBBBBBBBBDBBBBBBDDBBBDDDDBDBBBDBBDDDDDDDDDDDDBBDDDDDDBBBBBBBBBBDDDDBDDBDBAAABAB","FFFFFFFFFGFFFFFFFFFFEEEEDDDBBBDEEDDDDDFFFFEEEBDDBDDBDBDDBBDBDBDDBBBBBDBBDBBBBBBDBBDBBDBBBBBBBBBBBBBBBBBBBDBDDBDDDDDBBBDEDFFGFFFF","FFFFDBBDDDBBBBBDBDDDDDDEDDEDBBDDDBBDDBDDDFEFFFEEFFEEEEEDDDDDDDDDDBBDBBDBBDDDDDBBBDBBBDDDBDDDDDBBBBBDDCDDCCCCCCCCCCCECEEFGGGGFFFF","ABDDEFBAAABEEEEEEEEDEDDDDEDEBBBDDFFEDDDBBBBBAAAABBAAABEFEEEDBDBBDBBBDCCCCDCCCCCBBBBBBBBBBBCCCBBBBBBCDCCDDCCCCCCCCCCDEEEFGFAAAAAA","LLLLXXOIGGFBBAAAAAABAAAAAAABEEDDDFABBBBEDCCFGGIILLLIGGEAAEEEDDDDCDDDDBBBDBCBBBBBBBDBBBCCCCCCCCCCCBBBBBBCCCCCCCCCCDCBBBDEFGIIIIIL","ZccfklqxxqaOLIIIIIGFGGGGIIIFBABBDFGFEFFEFFIXXYZZXXccccOGGAAAACCDDCBDBEDBCBEEEEEEDDDDDEEFFCECECCCCCBBCCCCCCCCCCCCCCCCDEEEFFIOYZZZ","Ydnprtsrrsw000xxxkdbcccccccLIILLLXXXLIEEFEIZYZZbdjmnorxyqOLGGFFCCFEEFAAEFFAAAAAACCEEEDCFFAAAACEEEECEEECEECCEEEEEEECCCAAAAFFGOZZb","mprpppoppptsrsrvsrpqnlnpnprx00xxlfddcOIIFAIZbklopsvwy00z3//4qfdOOaTOLLOTaTLIILIGFEAAAFFFGGLIGAAAAACAAAAAAAAAAAAAAAACCFGILOObfhll","gghhhmopprrpprswyz1002110011zz1yyywvolfYLGIXZgmtz001123443369/++qq0xq0+++4+mx+xkZOIILTabccffZLLLLLFGGGLIGILIGIIIGILOOTfkkkgfghjj","jkgfdgghhkmortwzyz598855885555411ywytrojfbOLXbkjjtz1024348985553ss2632365563262104+++0xunmonjlqxqkbfkqqqmmxxxxxxqxxxxnhfbdddfhml","yvrooonhgdfhmprtwvy234599955853541323ytrlnqkddhbbgdfhjlytrv03885//85458888888888666621z0wrfdbZmtttywwwttvvvvwyzzyssomgfffkls0300","44300wsojhfdfljjmorvwvyyzwzy132599521yqhlrpptrnjjhggjgdzwyvtroosvz3+9545998888999/9533vlmjdZblzztsstsvvwyyz0010yvrnkghjmot8///55","998540vsommjlhdfjnnlhghlmotvwz84592wsjTOadddhnpojgaaps1vw0srmhffhfjszwrpt1888slptss1z1wnogbbl01wttpoppopvvwy0ytpolgdlooppzmbjz95","328850zzyyvspoptyvojjffjlnpswy3211yrlONUXXTTZbddbgjmjrsryspnhdbbdhllhjjjms198rdflrvv13zrkZXbmrvtrponnlljmqoswnjkhgjltrsvrphXXYs/","o194854950yzz1111wrnmjgfhlostwzzyvtplLJQTXXYbopror+420swspokfgjlnnmnrvwz13yv0ystvvtsyvfYXXcjmoppnjhhhjhjlnmprnljhjrrjjy0ztjXXXYb","lz5/98952228888820ytpnkfgkmpuvvtrrmmkOMPOXXo//////5883zwrnhfglprwwlv21y2/94phgfdddfovwrbZdjjjlmljhghhllnpprtwwvtrs0mcr1133pTaZZb","YZdo394859988888841yromgfhlosttrolhjhaRPPXXj/45555885zyvnjglooporwww14211494ndbdddhrz49zrpljghhffgjnnqpsvvwz04420z3jjn10340aOaYZ","flnr038488888888841ywsnhfjmpvrmjlnnoodSPQRXXp/5888893wvrmhfhllswv551vz9/pfy04vgghjow488yppnffghfgjnrtsvwy02345559/lYat1z22rbXaUd","o3/1z95388888884310ywtphfjorplhjnrprtlQNQQPOXw998843ztrqnggkkjt8/84931yuyktp1/vhhfjv593yvvpdgnmnnouvz312++//////0hUUap1y5ybYYYUd","2943888988888841wprrronhgkjljjjnqoooruOKPPPQTZs12221srsonhhnpomv38553waTdovlm99hgqomz9zywvohgmmquy0z294pleinuxkbTRPPPe01ybZbZZZd","p/3588888885950yvpppnmjgfhjlmnnlnqoosxUKPPQQSaboovpgljtvpnhjpupmo283scOPNPekd34bdvzspz41yvlgmmhgrojjz92vfNPSNOTMNNKNPSs0fYdbfbnh","d34888888821ztsssspnmmjffgklmmmjloqrs0UKPQQSSSadnnmdhm11vrlhnsyyjy/3kXKKNNPad12hcs510syyvpjlprndhddk139/aNPPNPPNKJKNPQexdZddgdsj","Zr958888841tmptsspnmjjhffhhhjllllmoppxeKNSSSVWeXdhvyz494zslhqty12mv4fMKJKNPRZr0hby/994wsnhlrpvoo300t389fOKPPPPPNKJKNPPewfZffgnwn","Zj/58843311vz0vrnlmjhhghjnnnmmnnonmwyxnJNWSWSSVUYbnv59854yols144/mg0ZJKJKPPQUglRQv4y31zrjmrvw0pp88932zofMNPNNNNPKKKKPRZhbZgZhvwn","bb28481z1zy0zypmloommlhhlnqrsurrsvmo23rJKWSWSQSSSUfsw3888zsjn1559zngTKKKKNPSUcfUPr1ortlhgpyz45po855/1w3pTMNKKNNNKKKKPXYbYbddgghm","bZo+34410vnroljjpspnmlkgjnqrstuvvwynr1aJNSWWSQQQSVbuy3982rlhlv4589/hMKNNPPPPVacaPe01hhjglt145/yn949899+rZYXNNNNNNNNQYXbdghlobgdd","bbm158480vrfdfhttpqnmljghmnpnnouv01zjRKSWWWSSQQQSVjv05892skhloz9859mMPQQQQQQSWadRSuznbnhn18559pm/4498834v8bXRPPPRXRUZbpkjtpfhgdb","dny1/wj998zw0yrsrpqqnmjhgjovrnmorw11aPWWWWWSSSSQSSex08885vjkorz9886uaQVSVWSSWSUkgdwvrdhlmw9853zp93z3z31w1/sYXXUQTXadkwodfnndgffd","swt0vlj484344vltvvtrppplhhnvvonrst1hRWWWWWWWWWSQSPQi38892ujgnsz4884qaSSSSSSSVSdkpmptlYgojj98848y484392tmmogdaXXXXXTYhabjfjjhtz1t","/924yoz554582soy11zwvtsplgjppqprrsuOWWWWWWWWWWSSSSSU09584smhlv0t191kaWQSSQVPPSdrvvsjbhpnjb19848w394/qdaaTXagorgXXeWWepyfbbhny/52","85483v8884210yyz01zyvsssolhjmnnnnmhRWWWWWWWWWWWWWSUgv5//8yphlv1yw3vbSSSWWWVPNParz4zbhrpnmhw/505tz18oUUXXTYajsrjaeWWeZagbZdhhjw35","8455895511zzwvvwvyz0wssrqnmhkjjgbdcUWWWWWWWWWWWUaflvwywvzvnmt243yrfeWSWWWWSVSNNkw35yywwlmno42z1sw1uaWaTWWUagjaaegmhbbhhbblvttty8","8588848rtzvyvvtvvwyzysponmlhhhfbbggaVWWWWWWWWWRYnvvsljlnz1y14++/1pcUWWWWWWWWQKKRj1930zphqjfwywynpydeeXTVWWgofajqtnhvz5nbdnvvvs28","858854rm03842yvwvvwwvtrqonmhkjhgbdhfeWSWWWVWWUYjstvnhlrso39wjimipdaeWWWWWWWQNNNKKg+3ynjlphbjusulmdaaeXXXaWh+lmzs1thtv0ogjrzzty55","11984zmt35449841zyywtrrponlhjmmmkcaaeWWSSWWaTbusyyrnovztl1xgVSSSRUSSWVWWWWQPSSNKJM+3ohszyhbbUonlhbXaTXXYZadje35stmggfmsrv3+1r088","55812w32885888434410wtrpmlhhmonnkfUaaUQQRRacn131vnt145982jYSSQQPQQPNNNNPNKNNSPKKJHaznsywzgbRUnjjdbYTXRTcdZZaU89ztmnrow453s0rs598","48543485888884333410ytrronhgjqqjaSadnhTdlZZn983plz9+8952+fNPNKKJKJJHJJJJJHJKPNKMTaZgpvrrscaNRkhhdZYURSUdsjaTi/9240rw//9240yw3838","43/53889+8888533451ytponlnhkliUSVeTYdnq01bh493pjs45588zhndJJJHHHHHHHHHHHHHHJJJOMHJMfqpqnnZNKMffddTOQNSUYhxeUr9+135rhz324944489v1","vprv4991y8888888851vrqnlhjheQQUUVnjhfdUjmf2/44tjt49841sjhfJHHHHHHHHHGHHHHHHHHMTJHHHHOqjjfYNNNRbcZRQSSUXYcnhi058433thtz155323wnrw","18yv11yno5888988830wspomhfUPPUcTUgmgUagy+/9588zlp5++3251uaHHHHHHHHHHHHJHHHHHJTJHHHHHHgkdTNNNNNNOaNPWWSUUXYdr/49900nl02411z345wjp","991vosvyy498844331vtrppjTaPKNaqjZbYTTm++8588980np2+++888vcIHHHHHHHHHHHHHHHHHLOJHHHIJMaaTJJKKKKKNSSSWSSSSSUTjj2ww3vf3842434888835","1yyps53458884110y0yvrpqOOPKJNOZbgcTOb/589988892njv5++988zlaHHHHHHHHHHHHHHHHHOJHHHIOLLJJJHHJJJKNPQWWSSSVSSWUXXbst2pgz355988888898","z28895488884441yvywsrqaMKKJKPSaUaTUTb1394498884rhlrz1w393tjZKJHHHHHHHHHHGHHHHHHHHLJHJJHHJHJKNKKKNNMSVSWSQSSOXXdwzgs/885588888589","43588458888885211zvtrcMJKKJJNQWWWWSaYv/91w34888yngglojy/4srqOKJHHHHHJLZLLOaTJHHHHJJJJJHJJJNKJJJJKKPQSSWSPQPOXXajpcy/559yp+88500z","sw958888888888889410gMJKKKKKNQWSSWWSUf0454139112vmfddhpz4wjwqOMMKJJJXZmkbdfaOHHHKKJJJJJJKKKHHHJJJJKNPNNPNNNXXUTaUUs/5885r099zvsm","9885888888888895431nRNKKKNNKNPSSQSWWSTfs395588944yphZbbjy8vygNNMbdaTTafUOONKKKKKKMXJJJJJKJHJHHHHHHJKJJJNPNRTOUcZZUd478853z2925z3","88888888885311ytpnldSKKJNKNKNPQQQQQWWUTXdu4//3pv35wrdbdnr390aNNNOcdagRTQRRRNNRRPPOXJHJJKKKNJJHJHHJJJJJJKNPNPSUgffdat/+5895480389","8888888888850vspnhfdSNNNNKKNPPPQSWVVWWWTTabgkZby+zpnhdfhnv1yheURPRUURTSSSQYZbbUPQYLJJJJJKKNNNNKKKKJJJJHHJKKKPWSembUah2/588550888","8855588888541ytrmfdbVNSSPNKNPQSWW6WWWVWWVaTTTXXZjzwrngdjvvy11ucRQSQPRVQQVQRRRRSNNRMJKKJKKKKKNNKJKJJKKKKJKKNNNSSSWZTbdfr+58941988","59///5444330trpnjdbaRSSQNNNPQSWWWWWWWWWVUaYUUXYbjzvtohjqrz1gYXTRQQVSSSSSSQQSSSQQNNNNNNKNNNPNNQPNKKNPQPSSNKPVQSWVWeaYZbZd+9/w1/54","gjhjs13+40wtpnljfZUPSNNQNNPQVWWWWWWUWSQPRSVRXXgpumlljknnltfXaaaSaUSSSSSSSSSSSSSSSQQQSPNNPPNNPSWSSVQNWWWWSSWWWSWVVWUYYYYOO+zrvmjd","mnhbXTaagswsomlgaOQWWQWVVWWWWWWWSRaXMNMJMJMOZdnjhhdbdghhbZbbaUUUXXTUaaaUSVWWWVWWWSSSWSQSQQQQSSWWWWSWWWRMQQSVVVQQRTTYYXXMJOtjjhhf","jdYXXXXOOTbnqlaOMMNPWWVWVVWVSQMOTXXXLJIJIGXchlmlkgfbbbdfbYXbZXUXXXaaeVXTUVWWWWWWWWWWWWWWWWWWWWWWWWWWWWQMJJNQQNPQQOXYXXXZMIalcqno","XXXXXUQQWMMLMIIMQSQSWVVWWSNJJILXXXXXIGGLXXcggkaLIdffbZbbcccYYXXXXTMQWWaTVeWWWWWWWWWWWWWWWWWWWWWWVVVWWWWWQSWVVWWWSKIILLILXLMOMOdb","XXXXXRUWWQQNNQVVQMJQWWVQMJIIIIGILLIXLIIGIXYZcTFAALcffZXXaOOYXZbbZYORSWeaVWWWeeWWWWWWVSWWWWSSVVVSQQQQSSSSWWVSVSPNNIJIIMPNJMMNKJML","LILXTRRSVWWWWWSQQQSSQNMJIIIIGGGFFGIZLIGGGIXXXLFAACGIYZZTOMOYYdmjdYXXOJQWUWWWUUUVSSSSQNNPQQNMPQSNMJMPQSNNQSSVSIKQQJMMMSWWSQNJKPNJ","LXXXXOQPPPPNNRRRRRNLILIIGGGILIGGIIFLLGGGLTYXXOFAAAAAFGILXZZZZbljfddbZOLNQSQRROXXTOOOMLMLJJMIIIGGGGGIJJIIKNPQMGINPKPPPNNNNSRRMNML","TYYYXXYTOaaabbZZYXXLGIGGGGGLIIGXGGFGGGLTccYZLGAAAAAAAAGIOZZbbbddggfdbZXXTTTXXXXXXXLGXYXXGGLIGFAAABFFFACCEGIIGGLLMMIIIMOOOTXXTaaY","aaZZZZZZlqqnnnlkhZXLGIIILILXGIIIIIIIXZcZTYXLEAAAAAAAAAFGIXZbfhjjhfddcZYYYYYYXXXXXXXLILOXXXZbTLIGFFFFFFFGILXXLOZZTLIOOaaXXXXXXXOa","YZbZXYbbbjnmmmmjjfbZXLLLILLILIIIIGGGLYOIGFEAAAAAAAAAAAADGOZZZZfhhfdYLIILLXXXYYYYYYYZXOXLTZYYYZZYTLLLGILLXZYZZYXXTLXXXXXXXXXXXYYZ","bbghffhmmlnnnnnmmljgdccZXZXLXLGGGGGFAFGIGFAAAAAAAAAAAAAFGILXYZffdZXXLLILLXXXXXXXXXXLLXXYYXXXXXXYXIILOZfkggjjjjjhdZYYZYZZZbbbddbZ","bddfhhhhhgffffghjjhhgffddbccZZYXLLLIIGGIILXLLLLIIIGGGGILXOObgjlhgfdfkkqqqljgfdddbbbZTZZZZbbbbbbbdagklmmmnpppruuspfbbdddfgggfffbb","gfffffdfdddddbbbbbbbbbZbbZZbbbbcccccccccZYZZZfkkkkkfgkklkqxuurppprprooooooopprqpurrqqqqqoooorrrrrurprruutsssrponjgbZYZbdlnmjjhhg","nmmnmlllljkjjjjjhhhghggggfffddddddddddbbbbddfjloooorsstttssutvvtsstttsurrrrrrrpprrrrrpprrrrsstsstssssssssppnljgdbdbdghjlmmmmllmg"]}, function openingPose(elapsed        , aspect        , fov = 40) {
    const radians = Math.PI / 180;
    const vertical = Math.tan(fov * radians / 2);
    const horizontal = vertical * aspect;
    const halfView = Math.min(vertical, horizontal);
    // Fit the spherical silhouette at departure and both coasts at arrival.
    const orbit = 1 / Math.sin(Math.atan(.55 * halfView)) - 1;
    const arrival = Math.max(1700000 / vertical, 2850000 / horizontal) / 6378137;
    // Aim the upper-center ray tangent to Earth, preserving a band of sky.
    const horizon = Math.atan(.72 * vertical);
    const tangent = 1 - arrival * Math.sin(horizon);
    const tilt = Math.max(0, Math.asin(Math.max(-1, tangent)) - horizon);
    const t = Math.min(1, elapsed / 5000);
    const eased = t * t * (3 - 2 * t);
    return { distance: orbit * Math.pow(arrival / orbit, eased), tilt: tilt * eased, eased, halfView };
}, function cameraPose(value               ) {
    if (!value) return;
    const parts = value.split(",");
    if (parts.length !== 6 || parts.some(p => !p.trim())) return;
    const [latitude, longitude, altitude, distance, tilt, heading] = parts.map(Number);
    if (
        ![latitude, longitude, altitude, distance, tilt, heading].every(Number.isFinite) ||
        latitude < -85 ||
        latitude > 85 ||
        longitude < -180 ||
        longitude > 180 ||
        // Ocean targets can be on the seabed. A deeper target still needs an above-water eye.
        altitude < -12000 ||
        (altitude < -500 && altitude + distance * Math.cos(tilt * Math.PI / 180) < 0) ||
        altitude > 9000 ||
        distance < 20 ||
        // Slant range can exceed the 40,000 km photo altitude. Allow the opening orbit.
        distance > 62500000 ||
        tilt < 0 ||
        tilt > 89
    )
        return;
    return {
        target: { latitude, longitude, altitude },
        distance,
        tilt,
        heading: ((heading % 360) + 360) % 360
    };
});
