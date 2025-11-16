import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Container,
  Paper,
  TextField,
  Button,
  Typography,
  Box,
  List,
  ListItem,
  ListItemText,
  Chip,
  Pagination,
  CircularProgress,
  Alert,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Grid,
} from '@mui/material';
import { useAuth, api } from '../contexts/AuthContext';
import { HighlightText } from '../components/HighlightText';

const Search = () => {
  const { user } = useAuth();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState({ documents: [], pages: [] });
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [filters, setFilters] = useState({
    fileType: '',
    minConfidence: '',
  });

  const handleSearch = async (searchPage = 1) => {
    if (!query.trim()) {
      return;
    }

    setLoading(true);
    try {
      const response = await api.get('/search', {
        params: {
          q: query,
          page: searchPage,
          limit: 10,
          ...filters,
        },
      });
      setResults(response.data.results);
      setTotalPages(response.data.pagination.pages);
      setPage(searchPage);
    } catch (error) {
      console.error('Search error:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    handleSearch(1);
  };

  return (
    <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
      <Typography 
        variant="h4" 
        component="h1" 
        gutterBottom
        sx={{ 
          fontWeight: 700,
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          mb: 3,
        }}
      >
        Search Documents
      </Typography>

      <Paper 
        sx={{ 
          p: 4, 
          mb: 4,
          background: 'linear-gradient(to bottom, #ffffff 0%, #f8fafc 100%)',
          borderRadius: 3,
        }}
      >
        <form onSubmit={handleSubmit}>
          <Grid container spacing={2} alignItems="center">
            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                label="Search Query"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Enter search terms..."
                sx={{
                  '& .MuiOutlinedInput-root': {
                    backgroundColor: 'white',
                  },
                }}
              />
            </Grid>
            <Grid item xs={12} md={2}>
              <FormControl fullWidth>
                <InputLabel>File Type</InputLabel>
                <Select
                  value={filters.fileType}
                  label="File Type"
                  onChange={(e) =>
                    setFilters({ ...filters, fileType: e.target.value })
                  }
                >
                  <MenuItem value="">All</MenuItem>
                  <MenuItem value="pdf">PDF</MenuItem>
                  <MenuItem value="image">Image</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} md={2}>
              <TextField
                fullWidth
                label="Min Confidence"
                type="number"
                value={filters.minConfidence}
                onChange={(e) =>
                  setFilters({ ...filters, minConfidence: e.target.value })
                }
                inputProps={{ min: 0, max: 100 }}
              />
            </Grid>
            <Grid item xs={12} md={2}>
              <Button
                type="submit"
                variant="contained"
                fullWidth
                disabled={loading}
                sx={{
                  py: 1.5,
                  background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                  '&:hover': {
                    background: 'linear-gradient(135deg, #764ba2 0%, #667eea 100%)',
                  },
                }}
              >
                Search
              </Button>
            </Grid>
          </Grid>
        </form>
      </Paper>

      {loading && (
        <Box sx={{ display: 'flex', justifyContent: 'center', my: 4 }}>
          <CircularProgress />
        </Box>
      )}

      {!loading && query && (
        <Box>
          <Typography variant="h6" gutterBottom>
            Search Results ({results.pages.length} pages found)
          </Typography>

          {results.pages.length === 0 ? (
            <Alert 
              severity="info"
              sx={{ 
                borderRadius: 2,
                '& .MuiAlert-icon': {
                  fontSize: 28,
                },
              }}
            >
              No results found. Try different search terms.
            </Alert>
          ) : (
            <List sx={{ p: 0 }}>
              {results.pages.map((page, index) => (
                <Paper 
                  key={page.id} 
                  sx={{ 
                    mb: 2, 
                    p: 3,
                    borderRadius: 2,
                    transition: 'all 0.3s ease',
                    '&:hover': {
                      boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)',
                      transform: 'translateY(-2px)',
                    },
                  }}
                  elevation={1}
                >
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', mb: 2 }}>
                    <Box>
                      <Typography 
                        variant="subtitle1" 
                        sx={{ 
                          fontWeight: 600,
                          mb: 0.5,
                        }}
                      >
                        <Link 
                          to={`/document/${page.document.id}`}
                          style={{ 
                            color: '#667eea',
                            textDecoration: 'none',
                            fontWeight: 600,
                          }}
                        >
                          {page.document.title}
                        </Link>
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        Page {page.pageNumber}
                      </Typography>
                    </Box>
                    <Chip
                      label={`${page.confidence.toFixed(1)}% confidence`}
                      size="small"
                      color={page.confidence < 70 ? 'error' : 'success'}
                      sx={{ 
                        fontWeight: 600,
                      }}
                    />
                  </Box>
                  <Box
                    sx={{
                      p: 2,
                      borderRadius: 1,
                      backgroundColor: '#f8fafc',
                      borderLeft: '4px solid #667eea',
                    }}
                  >
                    <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.7 }}>
                      <HighlightText text={page.text} query={query} />
                    </Typography>
                  </Box>
                </Paper>
              ))}
            </List>
          )}

          {totalPages > 1 && (
            <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}>
              <Pagination
                count={totalPages}
                page={page}
                onChange={(e, value) => handleSearch(value)}
              />
            </Box>
          )}
        </Box>
      )}
    </Container>
  );
};

export default Search;

