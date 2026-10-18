import { Bell } from "lucide-react";
import FloatingPanel from "../ui/floatingPanel.jsx";
import { EmptyState } from "../ui/stateMessage.jsx";

export default function ComingSoon({ onClose }) {
    return (
        <FloatingPanel
            title="Alerts"
            icon={Bell}
            onClose={onClose}
            defaultRect={{ x: 64, y: 12, width: 360, height: 240 }}
            resizable={false}
        >
            <EmptyState
                title="Alerts are coming soon"
                description="Get notified when a country's tension index spikes or a watched keyword appears in the news."
            />
        </FloatingPanel>
    );
}
