import React, { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { Container, Box, Typography, CircularProgress } from "@mui/material";
import AdvancedSearch from "../components/AdvancedSearch";
import SearchResults from "../components/SearchResults";
import { searchProjects } from "../services/searchService";

const SearchPage = () => {
  const [searchParams] = useSearchParams();
  const [results, setResults] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [initialSearch, setInitialSearch] = useState("");

  // Handle initial search from URL query params
  useEffect(() => {
    const query = searchParams.get("q");
    if (query) {
      setInitialSearch(query);
      handleSearch({ query });
    }
  }, [searchParams]);

  const handleSearch = async (searchParams) => {
    setIsLoading(true);
    try {
      const { results } = await searchProjects({
        ...searchParams,
        limit: 20,
      });
      setResults(results);
    } catch (error) {
      console.error("Search error:", error);
      // Handle error (e.g., show error message)
    } finally {
      setIsLoading(false);
    }
  };

  const handleResultClick = (property) => {
    // You can add analytics or other tracking here
    console.log("Property viewed:", property.id);
  };

  return (
    <Container maxWidth="xl" sx={{ py: 4 }}>
      <Box mb={4}>
        <Typography variant="h4" component="h1" gutterBottom>
          Find Your Perfect Property
        </Typography>
        <Typography variant="subtitle1" color="text.secondary">
          Search through our extensive collection of properties
        </Typography>
      </Box>

      <AdvancedSearch
        onSearchResults={setResults}
        initialQuery={initialSearch}
      />

      <Box mt={4}>
        <SearchResults
          results={results}
          loading={isLoading}
          onResultClick={handleResultClick}
        />
      </Box>
    </Container>
  );
};

export default SearchPage;
