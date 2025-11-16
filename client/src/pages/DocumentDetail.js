import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Container,
  Paper,
  Typography,
  Box,
  CircularProgress,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Tabs,
  Tab,
  Alert,
  Grid,
  List,
} from '@mui/material';
import { useAuth, api } from '../contexts/AuthContext';
import { toast } from 'react-toastify';
import { HighlightText } from '../components/HighlightText';
import io from 'socket.io-client';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';
const socket = io(API_URL);

const DocumentDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [document, setDocument] = useState(null);
  const [pages, setPages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedPage, setSelectedPage] = useState(null);
  const [reOcrDialog, setReOcrDialog] = useState(false);
  const [editTextDialog, setEditTextDialog] = useState(false);
  const [editText, setEditText] = useState('');
  const [tab, setTab] = useState(0);
  const [reOcrParams, setReOcrParams] = useState({
    language: 'eng',
  });

  useEffect(() => {
    fetchDocument();
    
    // Listen for progress updates
    socket.on(`document:${id}:progress`, (data) => {
      if (data.status === 'completed') {
        fetchDocument(); // Refresh document data
        toast.success('OCR processing updated!');
      }
    });

    return () => {
      socket.off(`document:${id}:progress`);
    };
  }, [id]);

  const fetchDocument = async () => {
    try {
      const response = await api.get(`/documents/${id}`);
      setDocument(response.data.document);
      setPages(response.data.pages);
    } catch (error) {
      toast.error('Failed to fetch document');
      navigate('/dashboard');
    } finally {
      setLoading(false);
    }
  };

  const handleReOcr = async () => {
    if (!selectedPage) return;

    try {
      await api.post(
        `/documents/${id}/pages/${selectedPage.pageNumber}/re-ocr`,
        reOcrParams
      );
      toast.success('Re-OCR job queued');
      setReOcrDialog(false);
      setSelectedPage(null);
    } catch (error) {
      toast.error('Failed to queue re-OCR');
    }
  };

  const handleEditText = async () => {
    if (!selectedPage) return;

    try {
      await api.put(`/documents/${id}/pages/${selectedPage.pageNumber}/text`, {
        text: editText,
      });
      toast.success('Text updated');
      setEditTextDialog(false);
      setSelectedPage(null);
      fetchDocument();
    } catch (error) {
      toast.error('Failed to update text');
    }
  };

  const openReOcrDialog = (page) => {
    setSelectedPage(page);
    setReOcrParams({ language: document.ocrLanguage || 'eng' });
    setReOcrDialog(true);
  };

  const openEditDialog = (page) => {
    setSelectedPage(page);
    setEditText(page.text);
    setEditTextDialog(true);
  };

  if (loading) {
    return (
      <Container sx={{ mt: 4, textAlign: 'center' }}>
        <CircularProgress />
      </Container>
    );
  }

  if (!document) {
    return null;
  }

  return (
    <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 4 }}>
        <Typography 
          variant="h4" 
          component="h1"
          sx={{ 
            fontWeight: 700,
            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
          }}
        >
          {document.title}
        </Typography>
        <Button 
          variant="outlined" 
          onClick={() => navigate('/dashboard')}
          sx={{ 
            textTransform: 'none',
            fontWeight: 500,
          }}
        >
          Back to Dashboard
        </Button>
      </Box>

      <Paper 
        sx={{ 
          p: 4, 
          mb: 3,
          background: 'linear-gradient(to bottom, #ffffff 0%, #f8fafc 100%)',
          borderRadius: 3,
        }}
      >
        <Grid container spacing={3}>
          <Grid item xs={12} sm={6} md={3}>
            <Box>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 1, fontWeight: 500 }}>
                File Type
              </Typography>
              <Chip 
                label={document.fileType.toUpperCase()} 
                sx={{ 
                  fontWeight: 600,
                  backgroundColor: document.fileType === 'pdf' ? '#fee2e2' : '#dbeafe',
                  color: document.fileType === 'pdf' ? '#dc2626' : '#2563eb',
                }}
              />
            </Box>
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <Box>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 1, fontWeight: 500 }}>
                Status
              </Typography>
              <Chip
                label={document.status}
                color={
                  document.status === 'completed'
                    ? 'success'
                    : document.status === 'processing'
                    ? 'info'
                    : 'error'
                }
                sx={{ fontWeight: 500 }}
              />
            </Box>
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <Box>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 1, fontWeight: 500 }}>
                Pages Processed
              </Typography>
              <Typography variant="h6" sx={{ fontWeight: 600 }}>
                {document.processedPages}/{document.totalPages}
              </Typography>
            </Box>
          </Grid>
          {document.tags && document.tags.length > 0 && (
            <Grid item xs={12} md={3}>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 1, fontWeight: 500 }}>
                Tags
              </Typography>
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                {document.tags.map((tag, index) => (
                  <Chip 
                    key={index} 
                    label={tag} 
                    size="small" 
                    sx={{ 
                      backgroundColor: '#f1f5f9',
                      fontWeight: 500,
                    }}
                  />
                ))}
              </Box>
            </Grid>
          )}
        </Grid>
      </Paper>

      <Paper sx={{ borderRadius: 3, overflow: 'hidden' }}>
        <Tabs 
          value={tab} 
          onChange={(e, v) => setTab(v)}
          sx={{
            borderBottom: '1px solid #e2e8f0',
            '& .MuiTab-root': {
              textTransform: 'none',
              fontWeight: 600,
            },
          }}
        >
          <Tab label="Pages" />
          <Tab label="Search in Document" />
        </Tabs>

        {tab === 0 && (
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow sx={{ backgroundColor: '#f8fafc' }}>
                  <TableCell sx={{ fontWeight: 600 }}>Page</TableCell>
                  <TableCell sx={{ fontWeight: 600 }}>Confidence</TableCell>
                  <TableCell sx={{ fontWeight: 600 }}>Text Preview</TableCell>
                  <TableCell sx={{ fontWeight: 600 }}>Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {pages.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={4} align="center" sx={{ py: 8 }}>
                      <Typography variant="body1" color="text.secondary">
                        No pages processed yet
                      </Typography>
                    </TableCell>
                  </TableRow>
                ) : (
                  pages.map((page) => (
                    <TableRow 
                      key={page._id}
                      sx={{ 
                        '&:hover': { 
                          backgroundColor: '#f8fafc',
                        },
                        transition: 'background-color 0.2s',
                      }}
                    >
                      <TableCell>
                        <Typography variant="body1" sx={{ fontWeight: 600 }}>
                          Page {page.pageNumber}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <Chip
                            label={`${page.confidence.toFixed(1)}%`}
                            color={page.confidence < 70 ? 'error' : 'success'}
                            size="small"
                            sx={{ fontWeight: 600 }}
                          />
                          {page.needsReview && (
                            <Chip
                              label="Review"
                              color="warning"
                              size="small"
                              sx={{ fontWeight: 500 }}
                            />
                          )}
                        </Box>
                      </TableCell>
                      <TableCell>
                        <Typography
                          variant="body2"
                          sx={{
                            maxWidth: '400px',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {page.text.substring(0, 100)}
                          {page.text.length > 100 ? '...' : ''}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Box sx={{ display: 'flex', gap: 1 }}>
                          <Button
                            size="small"
                            variant="outlined"
                            onClick={() => openEditDialog(page)}
                            sx={{ 
                              textTransform: 'none',
                              fontWeight: 500,
                            }}
                          >
                            Edit
                          </Button>
                          <Button
                            size="small"
                            variant="outlined"
                            onClick={() => openReOcrDialog(page)}
                            sx={{ 
                              textTransform: 'none',
                              fontWeight: 500,
                            }}
                          >
                            Re-OCR
                          </Button>
                        </Box>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </TableContainer>
        )}

        {tab === 1 && (
          <Box sx={{ p: 3 }}>
            <SearchInDocument documentId={id} pages={pages} />
          </Box>
        )}
      </Paper>

      {/* Re-OCR Dialog */}
      <Dialog 
        open={reOcrDialog} 
        onClose={() => setReOcrDialog(false)}
        PaperProps={{
          sx: { borderRadius: 3 }
        }}
      >
        <DialogTitle sx={{ fontWeight: 600 }}>Re-process OCR</DialogTitle>
        <DialogContent>
          <FormControl fullWidth sx={{ mt: 2 }}>
            <InputLabel>Language</InputLabel>
            <Select
              value={reOcrParams.language}
              label="Language"
              onChange={(e) =>
                setReOcrParams({ ...reOcrParams, language: e.target.value })
              }
            >
              <MenuItem value="eng">English</MenuItem>
              <MenuItem value="spa">Spanish</MenuItem>
              <MenuItem value="fra">French</MenuItem>
              <MenuItem value="deu">German</MenuItem>
            </Select>
          </FormControl>
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button 
            onClick={() => setReOcrDialog(false)}
            sx={{ textTransform: 'none', fontWeight: 500 }}
          >
            Cancel
          </Button>
          <Button 
            onClick={handleReOcr} 
            variant="contained"
            sx={{
              background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
              textTransform: 'none',
              fontWeight: 500,
            }}
          >
            Re-process
          </Button>
        </DialogActions>
      </Dialog>

      {/* Edit Text Dialog */}
      <Dialog
        open={editTextDialog}
        onClose={() => setEditTextDialog(false)}
        maxWidth="md"
        fullWidth
        PaperProps={{
          sx: { borderRadius: 3 }
        }}
      >
        <DialogTitle sx={{ fontWeight: 600 }}>Edit Page Text</DialogTitle>
        <DialogContent>
          <TextField
            fullWidth
            multiline
            rows={10}
            value={editText}
            onChange={(e) => setEditText(e.target.value)}
            sx={{ mt: 2 }}
          />
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button 
            onClick={() => setEditTextDialog(false)}
            sx={{ textTransform: 'none', fontWeight: 500 }}
          >
            Cancel
          </Button>
          <Button 
            onClick={handleEditText} 
            variant="contained"
            sx={{
              background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
              textTransform: 'none',
              fontWeight: 500,
            }}
          >
            Save
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
};

const SearchInDocument = ({ documentId, pages }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [results, setResults] = useState([]);
  const { api } = useAuth();

  const handleSearch = async () => {
    if (!searchQuery.trim()) {
      setResults([]);
      return;
    }

    try {
      const response = await api.get('/search', {
        params: {
          q: searchQuery,
          documentId,
        },
      });
      setResults(response.data.results.pages);
    } catch (error) {
      console.error('Search error:', error);
    }
  };

  return (
    <Box sx={{ p: 3 }}>
      <Box sx={{ display: 'flex', gap: 2, mb: 3 }}>
        <TextField
          fullWidth
          label="Search in document"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
          sx={{
            '& .MuiOutlinedInput-root': {
              backgroundColor: 'white',
            },
          }}
        />
        <Button 
          variant="contained" 
          onClick={handleSearch}
          sx={{
            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            textTransform: 'none',
            fontWeight: 500,
            px: 4,
          }}
        >
          Search
        </Button>
      </Box>

      {results.length > 0 && (
        <List sx={{ p: 0 }}>
          {results.map((result) => (
            <Paper 
              key={result.id} 
              sx={{ 
                p: 3, 
                mb: 2,
                borderRadius: 2,
                transition: 'all 0.3s ease',
                '&:hover': {
                  boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)',
                  transform: 'translateY(-2px)',
                },
              }}
              elevation={1}
            >
              <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 1 }}>
                Page {result.pageNumber}
              </Typography>
              <Box
                sx={{
                  p: 2,
                  borderRadius: 1,
                  backgroundColor: '#f8fafc',
                  borderLeft: '4px solid #667eea',
                }}
              >
                <Typography variant="body2" sx={{ lineHeight: 1.7 }}>
                  <HighlightText text={result.text} query={searchQuery} />
                </Typography>
              </Box>
            </Paper>
          ))}
        </List>
      )}

      {searchQuery && results.length === 0 && (
        <Alert 
          severity="info"
          sx={{ borderRadius: 2 }}
        >
          No results found in this document
        </Alert>
      )}
    </Box>
  );
};

export default DocumentDetail;

