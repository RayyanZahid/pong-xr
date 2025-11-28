const Shaders = {
    vertex: `
        attribute vec2 position;
        void main() {
            gl_Position = vec4(position, 0.0, 1.0);
        }
    `,
    fragment: `
        precision mediump float;
        uniform vec2 u_resolution;
        uniform float u_time;
        uniform vec2 u_ballPos;
        uniform vec2 u_p1Pos;
        uniform vec2 u_p2Pos;
        uniform vec2 u_paddleSize;
        
        // Trail
        #define TRAIL_LENGTH 20
        uniform vec2 u_trail[TRAIL_LENGTH];

        // SDF Functions
        float sdBox( in vec2 p, in vec2 b ) {
            vec2 d = abs(p)-b;
            return length(max(d,0.0)) + min(max(d.x,d.y),0.0);
        }

        float sdCircle( vec2 p, float r ) {
            return length(p) - r;
        }

        void main() {
            vec2 st = gl_FragCoord.xy / u_resolution.xy;
            // Correct aspect ratio for SDFs
            vec2 pos = st;
            pos.x *= u_resolution.x / u_resolution.y;
            
            // Background Grid
            float pixels = 50.0;
            float grid = step(0.98, fract(st.x * pixels)) + step(0.98, fract(st.y * pixels));
            vec3 bgColor = vec3(0.05, 0.05, 0.1) + vec3(0.1) * grid;

            // Trail Effect
            float trailGlow = 0.0;
            for (int i = 0; i < TRAIL_LENGTH; i++) {
                vec2 tPos = u_trail[i];
                // If trail point is 0,0 (uninitialized), skip
                if (tPos.x == 0.0 && tPos.y == 0.0) continue;
                
                tPos.y = 1.0 - tPos.y; // Flip Y
                tPos.x *= u_resolution.x / u_resolution.y;
                
                float d = distance(pos, tPos);
                // Fade out older points
                float fade = 1.0 - (float(i) / float(TRAIL_LENGTH));
                trailGlow += (0.002 / (d + 0.001)) * fade * 0.5;
            }
            
            bgColor += vec3(0.0, 0.8, 1.0) * trailGlow;

            // Game Elements
            
            // Paddle 1
            vec2 p1Center = u_p1Pos;
            p1Center.y = 1.0 - p1Center.y;
            p1Center.x *= u_resolution.x / u_resolution.y;
            float dP1 = sdBox(pos - p1Center, u_paddleSize * vec2(u_resolution.x/u_resolution.y, 1.0) * 0.5);
            
            // Paddle 2
            vec2 p2Center = u_p2Pos;
            p2Center.y = 1.0 - p2Center.y;
            p2Center.x *= u_resolution.x / u_resolution.y;
            float dP2 = sdBox(pos - p2Center, u_paddleSize * vec2(u_resolution.x/u_resolution.y, 1.0) * 0.5);
            
            // Ball
            vec2 bCenter = u_ballPos;
            bCenter.y = 1.0 - bCenter.y;
            bCenter.x *= u_resolution.x / u_resolution.y;
            float dB = sdCircle(pos - bCenter, 0.015 * (u_resolution.x/u_resolution.y));

            // Mix Elements
            vec3 finalColor = bgColor;
            
            // Add Paddles
            float p1Glow = 0.02 / abs(dP1);
            finalColor += vec3(0.0, 0.95, 1.0) * p1Glow * step(dP1, 0.0);
            finalColor += vec3(0.0, 0.95, 1.0) * p1Glow;
            
            float p2Glow = 0.02 / abs(dP2);
            finalColor += vec3(1.0, 0.0, 1.0) * p2Glow * step(dP2, 0.0);
            finalColor += vec3(1.0, 0.0, 1.0) * p2Glow;

            // Add Ball
            float bGlow = 0.02 / abs(dB);
            finalColor += vec3(1.0) * bGlow * step(dB, 0.0);
            finalColor += vec3(1.0) * bGlow;

            gl_FragColor = vec4(finalColor, 1.0);
        }
    `
};
