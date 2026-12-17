    tailwind.config = {
        theme: {
            extend: {
                fontFamily: {
                    sans: ['Inter', 'sans-serif'],
                    vintage: ['Courier Prime', 'Special Elite', 'monospace'],
                    cyber: ['Rajdhani', 'Orbitron', 'sans-serif'],
                },
                colors: {
                    brand: {
                        50: '#eff6ff',
                        100: '#dbeafe',
                        600: '#2563eb',
                        700: '#1d4ed8',
                        800: '#1e40af',
                        900: '#1e3a8a',
                        950: '#172554',
                    },
                    cyber: {
                        cyan: '#00f3ff',
                        magenta: '#ff0055',
                        yellow: '#fcee0a',
                        dark: '#030712',
                        panel: 'rgba(13, 22, 45, 0.85)'
                    },
                    vintage: {
                        paper: '#ede2c4',
                        ink: '#2b1e10',
                        stamp: '#991b1b',
                        line: '#5c4033'
                    }
                }
            }
        }
    }
