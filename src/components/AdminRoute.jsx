export default function AdminRoute({ children }) {
    // Authentication is bypassed: allow immediate access to admin panel
    return children
}
