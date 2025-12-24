import React from "react";
import {
  Box,
  Card,
  CardContent,
  CardMedia,
  Typography,
  Grid,
  Chip,
  Divider,
  Button,
  Paper,
  useTheme,
  useMediaQuery,
} from "@mui/material";
import { Link } from "react-router-dom";
import {
  LocationOn as LocationIcon,
  AttachMoney as PriceIcon,
  SquareFoot as AreaIcon,
  Bed as BedIcon,
  Bathtub as BathIcon,
  SearchOff as NoResultsIcon,
} from "@mui/icons-material";

const SearchResults = ({ results, loading, onResultClick }) => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("sm"));

  // Format price
  const formatPrice = (price) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(price);
  };

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" my={4}>
        <CircularProgress />
      </Box>
    );
  }

  if (!results || results.length === 0) {
    return (
      <Paper sx={{ p: 4, textAlign: "center", mt: 3 }}>
        <NoResultsIcon sx={{ fontSize: 60, color: "text.secondary", mb: 2 }} />
        <Typography variant="h6" color="textSecondary" gutterBottom>
          No properties found
        </Typography>
        <Typography variant="body1" color="textSecondary">
          Try adjusting your search or filter criteria
        </Typography>
      </Paper>
    );
  }

  return (
    <Grid container spacing={3}>
      {results.map((property) => (
        <Grid item xs={12} key={property.id}>
          <Card
            sx={{
              display: "flex",
              flexDirection: { xs: "column", md: "row" },
              height: "100%",
              transition: "transform 0.2s, box-shadow 0.2s",
              "&:hover": {
                transform: "translateY(-4px)",
                boxShadow: theme.shadows[8],
              },
            }}
            elevation={2}
          >
            {/* Property Image */}
            <Box
              sx={{
                width: { xs: "100%", md: 300 },
                height: { xs: 200, md: "auto" },
                position: "relative",
                flexShrink: 0,
              }}
            >
              <CardMedia
                component="img"
                image={property.images?.[0] || "/placeholder-property.jpg"}
                alt={property.name}
                sx={{
                  width: "100%",
                  height: "100%",
                  objectFit: "cover",
                }}
              />
              <Chip
                label={property.status}
                color={
                  property.status === "Available"
                    ? "success"
                    : property.status === "Sold"
                    ? "error"
                    : "default"
                }
                size="small"
                sx={{
                  position: "absolute",
                  top: 16,
                  right: 16,
                  fontWeight: "bold",
                  backdropFilter: "blur(4px)",
                  backgroundColor: "rgba(255, 255, 255, 0.9)",
                }}
              />
            </Box>

            {/* Property Details */}
            <Box sx={{ flex: 1, display: "flex", flexDirection: "column" }}>
              <CardContent sx={{ flex: 1, p: 3 }}>
                <Box
                  display="flex"
                  justifyContent="space-between"
                  alignItems="flex-start"
                  mb={1}
                >
                  <Typography variant="h6" component="h2" fontWeight="bold">
                    {property.name}
                  </Typography>
                  <Typography variant="h6" color="primary" fontWeight="bold">
                    {formatPrice(property.price)}
                  </Typography>
                </Box>

                <Box display="flex" alignItems="center" mb={2}>
                  <LocationIcon
                    fontSize="small"
                    color="action"
                    sx={{ mr: 0.5 }}
                  />
                  <Typography variant="body2" color="text.secondary">
                    {property.address || "Location not specified"}
                  </Typography>
                </Box>

                <Typography variant="body2" color="text.secondary" paragraph>
                  {property.description?.substring(0, 200)}
                  {property.description?.length > 200 ? "..." : ""}
                </Typography>

                <Box
                  display="flex"
                  flexWrap="wrap"
                  gap={2}
                  my={2}
                  sx={{ "& > *": { flex: "1 1 120px" } }}
                >
                  <Box display="flex" alignItems="center">
                    <AreaIcon fontSize="small" color="action" sx={{ mr: 1 }} />
                    <Typography variant="body2">
                      {property.area} sq.ft
                    </Typography>
                  </Box>
                  {property.bedrooms && (
                    <Box display="flex" alignItems="center">
                      <BedIcon fontSize="small" color="action" sx={{ mr: 1 }} />
                      <Typography variant="body2">
                        {property.bedrooms}{" "}
                        {property.bedrooms === 1 ? "Bed" : "Beds"}
                      </Typography>
                    </Box>
                  )}
                  {property.bathrooms && (
                    <Box display="flex" alignItems="center">
                      <BathIcon
                        fontSize="small"
                        color="action"
                        sx={{ mr: 1 }}
                      />
                      <Typography variant="body2">
                        {property.bathrooms}{" "}
                        {property.bathrooms === 1 ? "Bath" : "Baths"}
                      </Typography>
                    </Box>
                  )}
                </Box>

                <Box mt="auto" pt={2}>
                  <Divider sx={{ mb: 2 }} />
                  <Box
                    display="flex"
                    justifyContent="space-between"
                    alignItems="center"
                  >
                    <Box>
                      {property.tags?.map((tag) => (
                        <Chip
                          key={tag}
                          label={tag}
                          size="small"
                          sx={{ mr: 1, mb: 1 }}
                        />
                      ))}
                    </Box>
                    <Button
                      component={Link}
                      to={`/projects/${property.id}`}
                      variant="outlined"
                      color="primary"
                      size={isMobile ? "small" : "medium"}
                      onClick={() => onResultClick?.(property)}
                    >
                      View Details
                    </Button>
                  </Box>
                </Box>
              </CardContent>
            </Box>
          </Card>
        </Grid>
      ))}
    </Grid>
  );
};

export default SearchResults;
