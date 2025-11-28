class BackgroundShader {
    constructor() {
        this.canvas = document.createElement('canvas');
        this.canvas.id = 'bg-canvas';
        // Append to container instead of body
        const container = document.querySelector('.container');
        if (container) {
            container.appendChild(this.canvas);
        } else {
            document.body.appendChild(this.canvas);
        }

        this.gl = this.canvas.getContext('webgl');

        if (!this.gl) {
            console.error("WebGL not supported");
            return;
        }

        this.program = this.createProgram(Shaders.vertex, Shaders.fragment);
        this.positionLocation = this.gl.getAttribLocation(this.program, "position");

        // Uniforms
        this.resolutionLocation = this.gl.getUniformLocation(this.program, "u_resolution");
        this.timeLocation = this.gl.getUniformLocation(this.program, "u_time");
        this.ballPosLocation = this.gl.getUniformLocation(this.program, "u_ballPos");
        this.p1PosLocation = this.gl.getUniformLocation(this.program, "u_p1Pos");
        this.p2PosLocation = this.gl.getUniformLocation(this.program, "u_p2Pos");
        this.paddleSizeLocation = this.gl.getUniformLocation(this.program, "u_paddleSize");
        this.trailLocation = this.gl.getUniformLocation(this.program, "u_trail");

        this.buffer = this.gl.createBuffer();
        this.gl.bindBuffer(this.gl.ARRAY_BUFFER, this.buffer);
        this.gl.bufferData(
            this.gl.ARRAY_BUFFER,
            new Float32Array([
                -1.0, -1.0,
                1.0, -1.0,
                -1.0, 1.0,
                -1.0, 1.0,
                1.0, -1.0,
                1.0, 1.0,
            ]),
            this.gl.STATIC_DRAW
        );

        this.resize();
        window.addEventListener('resize', () => this.resize());
    }

    createShader(type, source) {
        const shader = this.gl.createShader(type);
        this.gl.shaderSource(shader, source);
        this.gl.compileShader(shader);
        if (!this.gl.getShaderParameter(shader, this.gl.COMPILE_STATUS)) {
            console.error(this.gl.getShaderInfoLog(shader));
            this.gl.deleteShader(shader);
            return null;
        }
        return shader;
    }

    createProgram(vsSource, fsSource) {
        const vs = this.createShader(this.gl.VERTEX_SHADER, vsSource);
        const fs = this.createShader(this.gl.FRAGMENT_SHADER, fsSource);
        const program = this.gl.createProgram();
        this.gl.attachShader(program, vs);
        this.gl.attachShader(program, fs);
        this.gl.linkProgram(program);
        if (!this.gl.getProgramParameter(program, this.gl.LINK_STATUS)) {
            console.error(this.gl.getProgramInfoLog(program));
            return null;
        }
        return program;
    }

    resize() {
        // Match container size
        this.canvas.width = this.canvas.clientWidth;
        this.canvas.height = this.canvas.clientHeight;
        this.gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    }

    render(time, gameState) {
        if (!this.gl) return;

        this.gl.useProgram(this.program);

        this.gl.enableVertexAttribArray(this.positionLocation);
        this.gl.bindBuffer(this.gl.ARRAY_BUFFER, this.buffer);
        this.gl.vertexAttribPointer(this.positionLocation, 2, this.gl.FLOAT, false, 0, 0);

        this.gl.uniform2f(this.resolutionLocation, this.canvas.width, this.canvas.height);
        this.gl.uniform1f(this.timeLocation, time * 0.001);

        // Pass Game State
        this.gl.uniform2f(this.ballPosLocation, gameState.ball.x, gameState.ball.y);

        this.gl.uniform2f(this.p1PosLocation, 0.0 + gameState.p1Paddle.width / 2, gameState.p1Paddle.y);
        this.gl.uniform2f(this.p2PosLocation, 1.0 - gameState.p2Paddle.width / 2, gameState.p2Paddle.y);

        this.gl.uniform2f(this.paddleSizeLocation, gameState.p1Paddle.width, gameState.p1Paddle.height);

        // Pass Trail
        if (gameState.trail && gameState.trail.length > 0) {
            // Flatten array: [x1, y1, x2, y2, ...]
            const trailData = new Float32Array(40); // 20 vec2s = 40 floats
            for (let i = 0; i < gameState.trail.length && i < 20; i++) {
                trailData[i * 2] = gameState.trail[i].x;
                trailData[i * 2 + 1] = gameState.trail[i].y;
            }
            this.gl.uniform2fv(this.trailLocation, trailData);
        }

        this.gl.drawArrays(this.gl.TRIANGLES, 0, 6);
    }
}
