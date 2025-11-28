const GameConfig = {
    // Game Physics
    ball: {
        radius: 0.015,
        speedX: 0.01,
        speedY: 0.005,
        speedMultiplier: 1.1
    },
    paddle: {
        width: 0.02,
        height: 0.2
    },

    // Visuals
    colors: {
        p1: '#00f3ff', // Neon Blue
        p2: '#ff00ff', // Neon Pink
        ball: '#ffffff'
    },
    particles: {
        count: 20,
        lifeDecay: 0.02,
        size: 0.005
    }
};
