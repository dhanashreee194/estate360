import React, { useState, useEffect } from "react";
import {
  Box,
  TextField,
  Button,
  Grid,
  Paper,
  Typography,
  Slider,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Checkbox,
  FormGroup,
  FormControlLabel,
  Divider,
  Chip,
  IconButton,
  Collapse,
  useTheme,
  useMediaQuery,
} from "@mui/material";
import {
  Search as SearchIcon,
  FilterList as FilterListIcon,
  Clear as ClearIcon,
} from "@mui/icons-material";
import { searchProjects, getFilterOptions } from "../services/searchService";

const AdvancedSearch = ({ onSearchResults, initialQuery = "" }) => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("md"));

  // Search state
  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [filters, setFilters] = useState({
    status: [],
    propertyType: [],
    priceRange: [0, 10000000],
    location: "",
  });
  const [sortBy, setSortBy] = useState("createdAt");
  const [sortDirection, setSortDirection] = useState("desc");
  const [isFiltersOpen, setIsFiltersOpen] = useState(!isMobile);
  const [filterOptions, setFilterOptions] = useState({
    locations: [],
    statuses: [],
    propertyTypes: [],
    priceRange: { min: 0, max: 10000000 },
  });
  const [isLoading, setIsLoading] = useState(false);

  // Load filter options
  useEffect(() => {
    const loadFilterOptions = async () => {
      try {
        const options = await getFilterOptions();
        setFilterOptions(options);
        // Initialize price range
        setFilters((prev) => ({
          ...prev,
          priceRange: [options.priceRange.min, options.priceRange.max],
        }));
      } catch (error) {
        console.error("Failed to load filter options:", error);
      }
    };

    loadFilterOptions();
  }, []);

  // Handle filter changes
  const handleFilterChange = (filterName) => (event) => {
    const value = event.target.value;
    setFilters((prev) => ({
      ...prev,
      [filterName]: Array.isArray(value) ? value : [value],
    }));
  };

  // Handle price range change
  const handlePriceRangeChange = (event, newValue) => {
    setFilters((prev) => ({
      ...prev,
      priceRange: newValue,
    }));
  };

  // Handle search submission
  const handleSearch = async (e) => {
    e?.preventDefault();
    setIsLoading(true);

    try {
      const searchParams = {
        query: searchQuery,
        status: filters.status,
        minPrice: filters.priceRange[0],
        maxPrice: filters.priceRange[1],
        location: filters.location,
        propertyType: filters.propertyType,
        sortBy,
        sortDirection,
      };

      const { results } = await searchProjects(searchParams);
      onSearchResults?.(results);
    } catch (error) {
      console.error("Search failed:", error);
      // Handle error (e.g., show error message)
    } finally {
      setIsLoading(false);
    }
  };

  // Reset all filters
  const resetFilters = () => {
    setSearchQuery("");
    setFilters({
      status: [],
      propertyType: [],
      priceRange: [filterOptions.priceRange.min, filterOptions.priceRange.max],
      location: "",
    });
    setSortBy("createdAt");
    setSortDirection("desc");
  };

  // Format price for display
  const formatPrice = (value) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(value);
  };

  return (
    <Box component="form" onSubmit={handleSearch}>
      <Paper sx={{ p: 2, mb: 3 }}>
        {/* Search Bar */}
        <Box display="flex" gap={2} mb={2}>
          <TextField
            fullWidth
            variant="outlined"
            placeholder="Search projects..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            InputProps={{
              startAdornment: (
                <SearchIcon sx={{ mr: 1, color: "text.secondary" }} />
              ),
            }}
          />
          <Button
            type="submit"
            variant="contained"
            color="primary"
            disabled={isLoading}
            startIcon={
              isLoading ? <CircularProgress size={20} /> : <SearchIcon />
            }
          >
            Search
          </Button>
          <Button
            variant="outlined"
            onClick={() => setIsFiltersOpen(!isFiltersOpen)}
            startIcon={<FilterListIcon />}
          >
            {isFiltersOpen ? "Hide Filters" : "Filters"}
          </Button>
        </Box>

        {/* Filters Panel */}
        <Collapse in={isFiltersOpen}>
          <Box
            sx={{
              mt: 2,
              pt: 2,
              borderTop: `1px solid ${theme.palette.divider}`,
            }}
          >
            <Grid container spacing={3}>
              {/* Status Filter */}
              <Grid item xs={12} md={6} lg={3}>
                <FormControl fullWidth>
                  <InputLabel>Status</InputLabel>
                  <Select
                    multiple
                    value={filters.status}
                    onChange={handleFilterChange("status")}
                    renderValue={(selected) => (
                      <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.5 }}>
                        {selected.map((value) => (
                          <Chip key={value} label={value} size="small" />
                        ))}
                      </Box>
                    )}
                  >
                    {filterOptions.statuses.map((status) => (
                      <MenuItem key={status} value={status}>
                        <Checkbox checked={filters.status.includes(status)} />
                        {status}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>

              {/* Property Type Filter */}
              <Grid item xs={12} md={6} lg={3}>
                <FormControl fullWidth>
                  <InputLabel>Property Type</InputLabel>
                  <Select
                    multiple
                    value={filters.propertyType}
                    onChange={handleFilterChange("propertyType")}
                    renderValue={(selected) => (
                      <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.5 }}>
                        {selected.map((value) => (
                          <Chip key={value} label={value} size="small" />
                        ))}
                      </Box>
                    )}
                  >
                    {filterOptions.propertyTypes.map((type) => (
                      <MenuItem key={type} value={type}>
                        <Checkbox
                          checked={filters.propertyType.includes(type)}
                        />
                        {type}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>

              {/* Location Filter */}
              <Grid item xs={12} md={6} lg={3}>
                <FormControl fullWidth>
                  <InputLabel>Location</InputLabel>
                  <Select
                    value={filters.location}
                    onChange={(e) =>
                      setFilters((prev) => ({
                        ...prev,
                        location: e.target.value,
                      }))
                    }
                    label="Location"
                  >
                    <MenuItem value="">Any Location</MenuItem>
                    {filterOptions.locations.map((location) => (
                      <MenuItem key={location} value={location}>
                        {location}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>

              {/* Sort By */}
              <Grid item xs={12} md={6} lg={3}>
                <FormControl fullWidth>
                  <InputLabel>Sort By</InputLabel>
                  <Select
                    value={`${sortBy}:${sortDirection}`}
                    onChange={(e) => {
                      const [sortBy, sortDirection] = e.target.value.split(":");
                      setSortBy(sortBy);
                      setSortDirection(sortDirection);
                    }}
                    label="Sort By"
                  >
                    <MenuItem value="createdAt:desc">Newest First</MenuItem>
                    <MenuItem value="createdAt:asc">Oldest First</MenuItem>
                    <MenuItem value="price:asc">Price: Low to High</MenuItem>
                    <MenuItem value="price:desc">Price: High to Low</MenuItem>
                    <MenuItem value="name:asc">Name: A to Z</MenuItem>
                    <MenuItem value="name:desc">Name: Z to A</MenuItem>
                  </Select>
                </FormControl>
              </Grid>

              {/* Price Range Slider */}
              <Grid item xs={12}>
                <Box sx={{ px: 2 }}>
                  <Typography gutterBottom>Price Range</Typography>
                  <Box sx={{ display: "flex", gap: 2, alignItems: "center" }}>
                    <Typography variant="body2" color="textSecondary">
                      {formatPrice(filters.priceRange[0])}
                    </Typography>
                    <Slider
                      value={filters.priceRange}
                      onChange={handlePriceRangeChange}
                      valueLabelDisplay="auto"
                      min={filterOptions.priceRange.min}
                      max={filterOptions.priceRange.max}
                      valueLabelFormat={formatPrice}
                      sx={{ flex: 1 }}
                    />
                    <Typography variant="body2" color="textSecondary">
                      {formatPrice(filters.priceRange[1])}
                    </Typography>
                  </Box>
                </Box>
              </Grid>
            </Grid>

            {/* Action Buttons */}
            <Box
              sx={{ mt: 3, display: "flex", justifyContent: "space-between" }}
            >
              <Button
                onClick={resetFilters}
                startIcon={<ClearIcon />}
                color="inherit"
              >
                Clear All Filters
              </Button>
              <Button
                type="submit"
                variant="contained"
                color="primary"
                disabled={isLoading}
                startIcon={
                  isLoading ? <CircularProgress size={20} /> : <SearchIcon />
                }
              >
                Apply Filters
              </Button>
            </Box>
          </Box>
        </Collapse>
      </Paper>
    </Box>
  );
};

export default AdvancedSearch;
