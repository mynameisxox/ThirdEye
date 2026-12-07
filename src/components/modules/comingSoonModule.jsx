import FloatingPanel from "../floatingPanel.jsx";
import { EmptyState } from "../ui.jsx";

export default function ComingSoon({ title, icon, onClose }) {
    return (
        <FloatingPanel title={title} icon={icon} onClose={onClose} defaultSize={{ width: 320, height: 200 }}>
            <EmptyState title="Coming soon" body="Alerts will tell you when a country's tension index rises sharply." />
        </FloatingPanel>
    );
}
