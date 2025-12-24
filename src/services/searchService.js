import { db } from "./firebaseConfig";
import { collection, query, where, getDocs, or, and } from "firebase/firestore";

export const searchProjects = async (searchParams) => {
  const {
    query: searchQuery = "",
    status = [],
    minPrice,
    maxPrice,
    location,
    propertyType = [],
    sortBy = "createdAt",
    sortDirection = "desc",
    limit = 20,
  } = searchParams;

  try {
    // Start with base query
    let projectsRef = collection(db, "projects");
    let conditions = [];

    // Text search (case-insensitive)
    if (searchQuery) {
      conditions.push(
        or(
          where("name", ">=", searchQuery),
          where("name", "<=", searchQuery + "\uf8ff"),
          where("description", ">=", searchQuery),
          where("description", "<=", searchQuery + "\uf8ff")
        )
      );
    }

    // Status filter
    if (status.length > 0) {
      conditions.push(where("status", "in", status));
    }

    // Price range
    if (minPrice !== undefined) {
      conditions.push(where("price", ">=", Number(minPrice)));
    }
    if (maxPrice !== undefined) {
      conditions.push(where("price", "<=", Number(maxPrice)));
    }

    // Location
    if (location) {
      conditions.push(where("location", "==", location));
    }

    // Property type
    if (propertyType.length > 0) {
      conditions.push(where("type", "in", propertyType));
    }

    // Build the query
    let q = query(
      projectsRef,
      and(...conditions)
      // Note: You might need to create appropriate indexes in Firestore
      // for compound queries with multiple where clauses
      // limit(limit)
    );

    const querySnapshot = await getDocs(q);
    let results = [];

    querySnapshot.forEach((doc) => {
      results.push({ id: doc.id, ...doc.data() });
    });

    // Client-side sorting
    results.sort((a, b) => {
      const aValue = a[sortBy] || 0;
      const bValue = b[sortBy] || 0;

      if (aValue < bValue) return sortDirection === "asc" ? -1 : 1;
      if (aValue > bValue) return sortDirection === "asc" ? 1 : -1;
      return 0;
    });

    // Apply limit after sorting
    if (limit) {
      results = results.slice(0, limit);
    }

    return { results, total: results.length };
  } catch (error) {
    console.error("Error searching projects:", error);
    throw error;
  }
};

// Get unique values for filters
export const getFilterOptions = async () => {
  try {
    const projectsRef = collection(db, "projects");
    const snapshot = await getDocs(projectsRef);

    const locations = new Set();
    const statuses = new Set();
    const propertyTypes = new Set();
    let minPrice = Infinity;
    let maxPrice = 0;

    snapshot.forEach((doc) => {
      const data = doc.data();
      if (data.location) locations.add(data.location);
      if (data.status) statuses.add(data.status);
      if (data.type) propertyTypes.add(data.type);
      if (data.price) {
        minPrice = Math.min(minPrice, data.price);
        maxPrice = Math.max(maxPrice, data.price);
      }
    });

    return {
      locations: Array.from(locations).sort(),
      statuses: Array.from(statuses).sort(),
      propertyTypes: Array.from(propertyTypes).sort(),
      priceRange: { min: minPrice === Infinity ? 0 : minPrice, max: maxPrice },
    };
  } catch (error) {
    console.error("Error getting filter options:", error);
    throw error;
  }
};
