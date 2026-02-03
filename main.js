const init = async () => {
    const Application = PIXI.Application;
    const Assets = PIXI.Assets;
    const Sprite = PIXI.Sprite;

    // Create application
    const app = new Application();
    await app.init({ background: '#111122', resizeTo: window });
    document.body.appendChild(app.canvas);

    // Load diffuse and normal map
    const diffuseTexture_zombie = await Assets.load("zombie-diffuse.png");
    const normalTexture_zombie = await Assets.load("zombie-normal.png");

    const diffuseTexture_derpson = await Assets.load("derpy-mcderpface_Diffuse.png");
    const normalTexture_derpson = await Assets.load("derpy-mcderpface_Normal.png");

    // Set nearest neighbor scaling (no smoothing)
    diffuseTexture_zombie.source.scaleMode = 'nearest';
    normalTexture_zombie.source.scaleMode = 'nearest';

    diffuseTexture_derpson.source.scaleMode = 'nearest';
    normalTexture_derpson.source.scaleMode = 'nearest';

    const zombie_sprite = Sprite.from(diffuseTexture_zombie);
    zombie_sprite.scale.set(4, 4);
    zombie_sprite.x = 200;
    zombie_sprite.y = 200;
    app.stage.addChild(zombie_sprite);

    const derpson_sprite = Sprite.from(diffuseTexture_derpson);
    derpson_sprite.scale.set(4, 4);
    derpson_sprite.x = 600;
    derpson_sprite.y = 600;
    app.stage.addChild(derpson_sprite);

    // Shaders as plain strings
    const vertex = `
        in vec2 aPosition;
        out vec2 vTextureCoord;

        uniform vec4 uInputSize;
        uniform vec4 uOutputFrame;
        uniform vec4 uOutputTexture;

        void main(void) {
            vec2 position = aPosition * uOutputFrame.zw + uOutputFrame.xy;
            position.x = position.x * (2.0 / uOutputTexture.x) - 1.0;
            position.y = position.y * (2.0 * uOutputTexture.z / uOutputTexture.y) - uOutputTexture.z;
            gl_Position = vec4(position, 0.0, 1.0);
            vTextureCoord = aPosition * (uOutputFrame.zw * uInputSize.zw);
        }
    `;

    const fragment = `
        in vec2 vTextureCoord;
        out vec4 finalColor;

        uniform sampler2D uTexture;
        uniform sampler2D uNormalMap;
        uniform vec4 uInputClamp;
        uniform float uLightX;
        uniform float uLightY;
        uniform float uLightZ;
        uniform float uAmbient;

        void main(void) {
            // Remap vTextureCoord to 0-1 range for normal map
            vec2 normalUV = (vTextureCoord - uInputClamp.xy) / (uInputClamp.zw - uInputClamp.xy);

            vec4 diffuse = texture(uTexture, vTextureCoord);
            vec3 normal = texture(uNormalMap, normalUV).rgb;

            normal = normalize(normal * 2.0 - 1.0);

            vec3 lightPos = vec3(uLightX, uLightY, uLightZ);
            vec3 lightDir = normalize(lightPos - vec3(normalUV, 0.0));

            float diff = max(dot(normal, lightDir), 0.0);

            vec3 color = (uAmbient + diff) * diffuse.rgb;
            finalColor = vec4(color, diffuse.a);
        }
    `;

    // Create filter with proper resource structure
    const normalMapFilter_zombie = new PIXI.Filter({
        glProgram: new PIXI.GlProgram({ vertex, fragment }),
        resources: {
            filterUniforms: {
                uLightX: { value: 0.5, type: 'f32' },
                uLightY: { value: 0.5, type: 'f32' },
                uLightZ: { value: 0.7, type: 'f32' },
                uAmbient: { value: 0.2, type: 'f32' }
            },
            uNormalMap: normalTexture_zombie.source
        }
    });

    // Create filter with proper resource structure
    const normalMapFilter_derpson = new PIXI.Filter({
        glProgram: new PIXI.GlProgram({ vertex, fragment }),
        resources: {
            filterUniforms: {
                uLightX: { value: 0.5, type: 'f32' },
                uLightY: { value: 0.5, type: 'f32' },
                uLightZ: { value: 0.7, type: 'f32' },
                uAmbient: { value: 0.2, type: 'f32' }
            },
            uNormalMap: normalTexture_derpson.source
        }
    });


    zombie_sprite.filters = [normalMapFilter_zombie];
    derpson_sprite.filters = [normalMapFilter_derpson];

    // Move light with mouse
    app.canvas.addEventListener('mousemove', (e) => {
        const rect = app.canvas.getBoundingClientRect();
        // Mouse position relative to canvas
        const mouseX = e.clientX - rect.left;
        const mouseY = e.clientY - rect.top;

        {
            // Convert to 0-1 UV relative to sprite (0=left/top, 1=right/bottom)
            const x = (mouseX - zombie_sprite.x) / zombie_sprite.width;
            const y = (mouseY - zombie_sprite.y) / zombie_sprite.height;

            normalMapFilter_zombie.resources.filterUniforms.uniforms.uLightX = x;
            normalMapFilter_zombie.resources.filterUniforms.uniforms.uLightY = -y;
        }
        {
            const x = (mouseX - derpson_sprite.x) / derpson_sprite.width;
            const y = (mouseY - derpson_sprite.y) / derpson_sprite.height;

            normalMapFilter_derpson.resources.filterUniforms.uniforms.uLightX = x;
            normalMapFilter_derpson.resources.filterUniforms.uniforms.uLightY = -y;
        }
    });
};

init();
