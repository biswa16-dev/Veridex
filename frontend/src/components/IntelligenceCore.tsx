export function IntelligenceCore() {
  return (
    <div
      className="relative flex min-h-[380px] w-full items-center justify-center overflow-visible sm:min-h-[460px]"
      role="img"
      aria-label="Veridex electric blue liquid glass intelligence orb"
    >
      {/* Layered Electric Blue backdrop so mix-blend-screen filters out black video background cleanly */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute h-[320px] w-[320px] rounded-full bg-gradient-to-br from-[#0084FF] via-[#319AFF] to-[#60B1FF] opacity-85 blur-[42px] sm:h-[390px] sm:w-[390px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute h-[250px] w-[250px] rounded-full bg-[#0A2E5C]/85 blur-[20px] sm:h-[300px] sm:w-[300px]"
      />

      {/* High-Fidelity Glassy Orb Video */}
      <video
        autoPlay
        loop
        muted
        playsInline
        className="orb-video-grade pointer-events-none relative z-10 h-[310px] w-[310px] scale-125 object-contain sm:h-[380px] sm:w-[380px]"
        src="https://future.co/images/homepage/glassy-orb/orb-purple.webm"
      />
    </div>
  );
}
