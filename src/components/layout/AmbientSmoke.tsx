export function AmbientSmoke() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      <div className="smoke-layer-a absolute -left-1/4 -top-1/4 h-[85vh] w-[90vw] rounded-full bg-[radial-gradient(circle_at_center,rgba(15,164,175,0.14)_0%,rgba(2,73,80,0.08)_42%,transparent_72%)] blur-3xl" />
      <div className="smoke-layer-b absolute -bottom-1/4 -right-1/4 h-[80vh] w-[85vw] rounded-full bg-[radial-gradient(circle_at_center,rgba(2,73,80,0.22)_0%,rgba(15,164,175,0.08)_45%,transparent_74%)] blur-3xl" />
      <div className="smoke-layer-c absolute left-1/4 top-1/3 h-[55vh] w-[60vw] rounded-full bg-[radial-gradient(circle_at_center,rgba(255,77,0,0.045)_0%,rgba(15,164,175,0.05)_48%,transparent_75%)] blur-3xl" />
    </div>
  );
}
