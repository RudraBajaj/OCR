import React, { useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDropzone } from 'react-dropzone';
import {
  Container,
  Paper,
  Typography,
  Box,
  Button,
  TextField,
  LinearProgress,
  Alert,
  Chip,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
} from '@mui/material';
import {
  CloudUpload as UploadIcon,
  InsertDriveFile as FileIcon,
  CheckCircle as CheckIcon,
  Cancel as CancelIcon,
} from '@mui/icons-material';
import { useAuth, api } from '../contexts/AuthContext';
import { toast } from 'react-toastify';
import io from 'socket.io-client';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';
const socket = io(API_URL);

const Upload = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [file, setFile] = useState(null);
  const [title, setTitle] = useState('');
  const [tags, setTags] = useState('');
  const [language, setLanguage] = useState('eng');
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState('');
  const [documentId, setDocumentId] = useState(null);

  // Listen for progress updates
  React.useEffect(() => {
    if (documentId) {
      socket.on(`document:${documentId}:progress`, (data) => {
        setStatus(data.message || data.status);
        if (data.progress !== undefined) {
          setProgress(data.progress);
        }
        if (data.status === 'completed') {
          toast.success('OCR processing completed!');
          setTimeout(() => {
            navigate(`/document/${documentId}`);
          }, 2000);
        }
        if (data.status === 'failed') {
          toast.error(`Processing failed: ${data.error}`);
        }
      });

      return () => {
        socket.off(`document:${documentId}:progress`);
      };
    }
  }, [documentId, navigate]);

  const onDrop = useCallback((acceptedFiles) => {
    if (acceptedFiles.length > 0) {
      const selectedFile = acceptedFiles[0];
      setFile(selectedFile);
      if (!title) {
        setTitle(selectedFile.name);
      }
    }
  }, [title]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/pdf': ['.pdf'],
      'image/*': ['.png', '.jpg', '.jpeg', '.tiff', '.bmp'],
    },
    maxFiles: 1,
    maxSize: 50 * 1024 * 1024, // 50MB
  });

  const handleUpload = async () => {
    if (!file) {
      toast.error('Please select a file');
      return;
    }

    setUploading(true);
    setProgress(0);
    setStatus('Uploading file...');

    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('title', title || file.name);
      formData.append('tags', tags);
      formData.append('language', language);

      const response = await api.post('/documents/upload', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
        onUploadProgress: (progressEvent) => {
          const percentCompleted = Math.round(
            (progressEvent.loaded * 100) / progressEvent.total
          );
          setProgress(percentCompleted);
        },
      });

      setDocumentId(response.data.document._id);
      setStatus('File uploaded. Starting OCR processing...');
      toast.success('File uploaded successfully!');
    } catch (error) {
      const message =
        error.response?.data?.message || 'Upload failed';
      toast.error(message);
      setStatus('Upload failed');
      setUploading(false);
    }
  };

  const languages = [
    { code: 'eng', name: 'English' },
    { code: 'spa', name: 'Spanish' },
    { code: 'fra', name: 'French' },
    { code: 'deu', name: 'German' },
    { code: 'chi_sim', name: 'Chinese (Simplified)' },
    { code: 'jpn', name: 'Japanese' },
    { code: 'ara', name: 'Arabic' },
    { code: 'rus', name: 'Russian' },
  ];

  return (
    <Container maxWidth="md" sx={{ mt: 4, mb: 4 }}>
      <Paper 
        sx={{ 
          p: 5,
          background: 'linear-gradient(to bottom, #ffffff 0%, #f8fafc 100%)',
        }}
      >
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
          Upload Document
        </Typography>

        <Box sx={{ mt: 4 }}>
          <Box
            {...getRootProps()}
            sx={{
              border: `3px dashed ${isDragActive ? '#667eea' : '#cbd5e1'}`,
              borderRadius: 4,
              padding: 6,
              textAlign: 'center',
              cursor: 'pointer',
              backgroundColor: isDragActive 
                ? 'rgba(102, 126, 234, 0.05)' 
                : file 
                  ? 'rgba(16, 185, 129, 0.05)'
                  : '#ffffff',
              transition: 'all 0.3s ease',
              '&:hover': {
                borderColor: '#667eea',
                backgroundColor: 'rgba(102, 126, 234, 0.05)',
                transform: 'translateY(-2px)',
                boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)',
              },
            }}
          >
            <input {...getInputProps()} />
            {file ? (
              <Box>
                <CheckIcon sx={{ fontSize: 64, color: '#10b981', mb: 2 }} />
                <Typography variant="h6" sx={{ fontWeight: 600, mb: 1 }}>
                  {file.name}
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                  {(file.size / 1024 / 1024).toFixed(2)} MB
                </Typography>
                <Button
                  variant="outlined"
                  color="error"
                  startIcon={<CancelIcon />}
                  onClick={(e) => {
                    e.stopPropagation();
                    setFile(null);
                  }}
                  sx={{ 
                    mt: 2,
                    textTransform: 'none',
                    fontWeight: 500,
                  }}
                >
                  Remove File
                </Button>
              </Box>
            ) : (
              <Box>
                <UploadIcon 
                  sx={{ 
                    fontSize: 80, 
                    color: isDragActive ? '#667eea' : '#94a3b8',
                    mb: 2,
                    transition: 'all 0.3s ease',
                  }} 
                />
                <Typography 
                  variant="h6" 
                  sx={{ 
                    fontWeight: 600,
                    mb: 1,
                    color: isDragActive ? '#667eea' : 'text.primary',
                  }}
                >
                  {isDragActive
                    ? 'Drop the file here'
                    : 'Drag & drop a file here'}
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                  or click to browse
                </Typography>
                <Chip 
                  label="PDF, PNG, JPG, TIFF, BMP (Max 50MB)"
                  size="small"
                  sx={{ 
                    backgroundColor: '#f1f5f9',
                    fontWeight: 500,
                  }}
                />
              </Box>
            )}
          </Box>
        </Box>

        <Box sx={{ mt: 4 }}>
          <TextField
            fullWidth
            label="Title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            margin="normal"
          />
          <TextField
            fullWidth
            label="Tags (comma-separated)"
            value={tags}
            onChange={(e) => setTags(e.target.value)}
            margin="normal"
            helperText="e.g., invoice, receipt, contract"
          />
          <FormControl fullWidth margin="normal">
            <InputLabel>OCR Language</InputLabel>
            <Select
              value={language}
              label="OCR Language"
              onChange={(e) => setLanguage(e.target.value)}
            >
              {languages.map((lang) => (
                <MenuItem key={lang.code} value={lang.code}>
                  {lang.name}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </Box>

        {uploading && (
          <Box 
            sx={{ 
              mt: 4,
              p: 3,
              borderRadius: 2,
              backgroundColor: '#f8fafc',
            }}
          >
            <Typography variant="body1" sx={{ fontWeight: 600, mb: 2 }}>
              {status}
            </Typography>
            <LinearProgress
              variant="determinate"
              value={progress}
              sx={{ 
                height: 8,
                borderRadius: 4,
                backgroundColor: '#e2e8f0',
                '& .MuiLinearProgress-bar': {
                  borderRadius: 4,
                  background: 'linear-gradient(90deg, #667eea 0%, #764ba2 100%)',
                },
              }}
            />
            <Typography 
              variant="body2" 
              color="text.secondary" 
              sx={{ mt: 1.5, textAlign: 'center', fontWeight: 500 }}
            >
              {progress}% Complete
            </Typography>
          </Box>
        )}

        <Box sx={{ mt: 4, display: 'flex', gap: 2 }}>
          <Button
            variant="contained"
            onClick={handleUpload}
            disabled={!file || uploading}
            fullWidth
            startIcon={<UploadIcon />}
            sx={{
              py: 1.5,
              background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
              '&:hover': {
                background: 'linear-gradient(135deg, #764ba2 0%, #667eea 100%)',
              },
              '&:disabled': {
                background: '#e2e8f0',
              },
            }}
          >
            {uploading ? 'Uploading...' : 'Upload & Process'}
          </Button>
          <Button
            variant="outlined"
            onClick={() => navigate('/dashboard')}
            disabled={uploading}
            sx={{ 
              textTransform: 'none',
              fontWeight: 500,
            }}
          >
            Cancel
          </Button>
        </Box>
      </Paper>
    </Container>
  );
};

export default Upload;

