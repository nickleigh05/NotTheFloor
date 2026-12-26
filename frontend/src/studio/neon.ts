// How neon looks: small programs (GLSL) that the graphics card runs for every point and pixel of a figure.

export const neonVertex = `
    varying vec3 tint;
    varying vec3 look;
    varying vec3 side;
    void main() {
        tint = instanceColor;
        vec4 seen = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
        look = normalize(-seen.xyz);
        side = normalize(normalMatrix * mat3(instanceMatrix) * normal);
        gl_Position = projectionMatrix * seen;
    }
`;
// the tube itself: nearly white in the middle, its color at the edge
export const tubeFragment = `
    varying vec3 tint;
    varying vec3 look;
    varying vec3 side;
    void main() {
        float middle = max(0.0, dot(normalize(side), normalize(look)));
        gl_FragColor = vec4(mix(tint, vec3(1.0), 0.4 * pow(middle, 4.0)), 1.0);
    }
`;
// a wider, see-through tube around it: the glow
export const glowFragment = `
    varying vec3 tint;
    varying vec3 look;
    varying vec3 side;
    void main() {
        float middle = max(0.0, dot(normalize(side), normalize(look)));
        gl_FragColor = vec4(tint, 0.5 * pow(middle, 2.2));
    }
`;
// under the feet: a dark spot so the figure stands out on the bright floor, with a ring in its color
export const shadowVertex = `
    varying vec3 tint;
    varying vec2 spot;
    void main() {
        tint = instanceColor;
        spot = position.xy;
        gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
    }
`;
export const shadowFragment = `
    varying vec3 tint;
    varying vec2 spot;
    void main() {
        float far = length(spot);
        float line = smoothstep(0.74, 0.8, far) * (1.0 - smoothstep(0.9, 0.96, far));
        float dark = 0.6 * (1.0 - smoothstep(0.55, 1.0, far));
        gl_FragColor = vec4(tint * line, max(line, dark));
    }
`;
