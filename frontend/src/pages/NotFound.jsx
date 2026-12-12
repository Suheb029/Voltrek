import { Box, Button, Container, Typography } from "@mui/material";
import { useNavigate } from "react-router-dom";
import ExploreOffIcon from "@mui/icons-material/ExploreOff";

export default function NotFound() {
  const navigate = useNavigate();

  return (
    <Container maxWidth="sm">
      <Box
        sx={{
          minHeight: "100vh",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          textAlign: "center",
          gap: 2,
        }}
      >
        <ExploreOffIcon sx={{ fontSize: 72, color: "primary.main" }} />
        <Typography variant="h2" fontWeight={700}>
          404
        </Typography>
        <Typography variant="h5" color="text.secondary">
          Page Not Found
        </Typography>
        <Typography variant="body1" color="text.secondary" sx={{ mb: 2 }}>
          The page you are looking for does not exist or has been moved.
        </Typography>
        <Box sx={{ display: "flex", gap: 2 }}>
          <Button variant="contained" onClick={() => navigate("/map")}>
            Go to Map
          </Button>
          <Button variant="outlined" onClick={() => navigate("/login")}>
            Go to Login
          </Button>
        </Box>
      </Box>
    </Container>
  );
}
