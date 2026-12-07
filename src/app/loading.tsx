export default function Loading() {
  return (
    <div
      style={{
        minHeight: "100vh",
        background: "var(--bg)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <div
        style={{
          width: 24,
          height: 24,
          border: "2px solid var(--surface-2)",
          borderTopColor: "var(--accent)",
          borderRadius: "50%",
          animation: "spin 0.75s linear infinite",
        }}
      />
    </div>
  );
}
