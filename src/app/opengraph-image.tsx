import { ImageResponse } from "next/og";

export const alt = "DeadZone Premium HyperOS ROM Builds by MEZO";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
    return new ImageResponse(
        (
            <div
                style={{
                    width: "100%",
                    height: "100%",
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "center",
                    padding: "72px",
                    color: "white",
                    background: "radial-gradient(circle at 20% 20%, #0e7490 0, #02050a 42%), radial-gradient(circle at 85% 20%, #86198f 0, #02050a 45%)",
                }}
            >
                <div style={{ display: "flex", fontSize: 28, letterSpacing: 8, color: "#67e8f9", textTransform: "uppercase" }}>DeadZone</div>
                <div style={{ display: "flex", marginTop: 28, maxWidth: 980, fontSize: 72, fontWeight: 900, lineHeight: 1.05 }}>
                    Premium HyperOS ROM Builds by MEZO
                </div>
                <div style={{ display: "flex", marginTop: 28, fontSize: 28, color: "#d4d4d8" }}>
                    Public catalog, supported devices, checksums, and official access.
                </div>
            </div>
        ),
        size,
    );
}
