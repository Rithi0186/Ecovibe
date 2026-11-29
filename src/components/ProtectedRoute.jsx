export default function ProtectedRoute({ children }) {
    // Authentication is bypassed: allow immediate access to all protected features
    return children
}
