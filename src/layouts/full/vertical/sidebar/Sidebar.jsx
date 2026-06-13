import { useMediaQuery, Box, Drawer, useTheme, Divider, Typography, Stack, TextField, InputAdornment } from '@mui/material';
import SidebarItems from './SidebarItems';
import config from 'src/context/config';
import { CustomizerContext } from 'src/context/CustomizerContext';
import { useContext, useState, useEffect } from 'react';
import { IconSearch } from '@tabler/icons-react';
import axios from 'axios';
import { URLS } from 'src/Url';

import defaultLogoSrc from '../../../../assets/images/logo.png';
const defaultLogo = defaultLogoSrc;

const normalizeLogoPath = (value) => {
  if (!value) return null;

  let cleanPath = String(value);

  // Handle potential backslashes or absolute paths from backend
  if (cleanPath.includes('uploads/')) {
    cleanPath = cleanPath.substring(cleanPath.indexOf('uploads/'));
  }

  cleanPath = cleanPath.replace(/\\/g, '/').replace(/^\/+/, '');

  return cleanPath
    .split('/')
    .map((segment) => encodeURIComponent(segment))
    .join('/');
};

const Sidebar = () => {
  const lgUp = useMediaQuery((theme) => theme.breakpoints.up('lg'));
  const { isCollapse, isSidebarHover, setIsSidebarHover, isMobileSidebar, setIsMobileSidebar } =
    useContext(CustomizerContext);

  const MiniSidebarWidth = config.miniSidebarWidth;
  const SidebarWidth = config.sidebarWidth;

  const theme = useTheme();
  const toggleWidth =
    isCollapse == 'mini-sidebar' && !isSidebarHover ? MiniSidebarWidth : SidebarWidth;

  const [logo, setLogo] = useState(defaultLogo);

  useEffect(() => {
    let isActive = true;

    const fetchLogo = async () => {
      try {
        const user = JSON.parse(localStorage.getItem('user'));
        const token = user?.token;
        if (!token) return;

        const response = await axios.post(
          URLS.GetGobalSettings,
          {},
          {
            headers: { Authorization: `Bearer ${token}` },
          },
        );
        const data = response.data?.policy;
        if (data?.applicaionLogo) {
          const encodedPath = normalizeLogoPath(data.applicaionLogo);
          if (!encodedPath) return;

          const candidateLogo = `https://api.doorstephub.com/${encodedPath}`;
          const preloader = new Image();

          preloader.onload = () => {
            if (isActive) {
              setLogo(candidateLogo);
            }
          };

          preloader.onerror = () => {
            if (isActive) {
              setLogo(defaultLogo);
            }
          };

          preloader.src = candidateLogo;
        } else if (isActive) {
          setLogo(defaultLogo);
        }
      } catch (error) {
        console.error('Error fetching sidebar logo:', error);
        if (isActive) {
          setLogo(defaultLogo);
        }
      }
    };

    fetchLogo();

    return () => {
      isActive = false;
    };
  }, []);

  const onHoverEnter = () => {
    if (isCollapse == 'mini-sidebar') {
      setIsSidebarHover(true);
    }
  };

  const onHoverLeave = () => {
    setIsSidebarHover(false);
  };

  if (lgUp) {
    return (
      <Box
        sx={{
          width: toggleWidth,
          flexShrink: 0,
          ...(isCollapse == 'mini-sidebar' && {
            position: 'absolute',
          }),
        }}
      >
        {/* ------------------------------------------- */}
        {/* Sidebar for desktop */}
        {/* ------------------------------------------- */}
        <Drawer
          anchor="left"
          open
          onMouseEnter={onHoverEnter}
          onMouseLeave={onHoverLeave}
          variant="permanent"
          PaperProps={{
            sx: {
              transition: theme.transitions.create('width', {
                duration: theme.transitions.duration.shortest,
              }),
              width: toggleWidth,
              boxSizing: 'border-box',
              overflow: 'hidden',
              background:
                'radial-gradient(circle at top left, rgba(24, 197, 188, 0.20), transparent 28%), linear-gradient(180deg, #0b2b34 0%, #0f2028 48%, #0b141a 100%)',
              color: '#d9f5f1',
              borderRight: '1px solid rgba(255, 255, 255, 0.06)',
              boxShadow: 'inset -1px 0 0 rgba(255, 255, 255, 0.03)',
            },
          }}
        >
          {/* ------------------------------------------- */}
          {/* Sidebar Box */}
          {/* ------------------------------------------- */}
          <Box
            sx={{
              height: '100%',
              px: 1.75,
              py: 1.5,
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
            }}
          >
            <Box
              sx={{
                flex: 1,
                minHeight: 0,
                overflowY: 'auto',
                overflowX: 'hidden',
                scrollbarWidth: 'none',
                msOverflowStyle: 'none',
                '&::-webkit-scrollbar': {
                  width: 0,
                  height: 0,
                  display: 'none',
                },
                '&::-webkit-scrollbar-track': {
                  background: 'transparent',
                },
                '&::-webkit-scrollbar-thumb': {
                  backgroundColor: 'transparent',
                },
              }}
            >
              <Box
                sx={{
                  px: 1.5,
                  py: 1.5,
                  borderRadius: 4,
                  border: '0',
                  background: 'transparent',
                  boxShadow: 'none',
                  mb: 1.25,
                }}
              >
                <Stack direction="row" alignItems="center" spacing={1.5}>
                  <Box
                    component="img"
                    src={logo}
                    alt="D-Hub logo"
                    onError={(e) => {
                      if (e.currentTarget.src !== defaultLogo) {
                        e.currentTarget.src = defaultLogo;
                      }
                    }}
                    sx={{
                      width: 72,
                      height: 72,
                      objectFit: 'contain',
                      display: 'block',
                      flexShrink: 0,
                    }}
                  />
                  <Box sx={{ minWidth: 0, flex: 1 }}>
                    <Typography variant="subtitle1" fontWeight={800} sx={{ lineHeight: 1.05 }}>
                      D-Hub Admin
                    </Typography>
                  </Box>
                </Stack>

                <TextField
                  fullWidth
                  size="small"
                  placeholder="Search menu, wallets, settlements..."
                  sx={{
                    mt: 1.5,
                    '& .MuiInputBase-root': {
                      color: '#d9f5f1',
                      borderRadius: 999,
                      backgroundColor: 'rgba(255, 255, 255, 0.03)',
                    },
                    '& .MuiOutlinedInput-notchedOutline': {
                      borderColor: 'rgba(110, 255, 241, 0.16)',
                    },
                  }}
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start">
                        <IconSearch size={16} color="#71e7da" />
                      </InputAdornment>
                    ),
                  }}
                />
              </Box>
              <Divider sx={{ borderColor: 'rgba(255, 255, 255, 0.06)', my: 1.5 }} />
              {/* ------------------------------------------- */}
              {/* Sidebar Items */}
              {/* ------------------------------------------- */}
              <SidebarItems />
            </Box>
            {/* <Profile /> */}
          </Box>
        </Drawer>
      </Box>
    );
  }

  return (
    <Drawer
      anchor="left"
      open={isMobileSidebar}
      onClose={() => setIsMobileSidebar(false)}
      variant="temporary"
      PaperProps={{
        sx: {
          width: SidebarWidth,
          overflow: 'hidden',
          background:
            'radial-gradient(circle at top left, rgba(24, 197, 188, 0.20), transparent 28%), linear-gradient(180deg, #0b2b34 0%, #0f2028 48%, #0b141a 100%)',
          color: '#d9f5f1',
          border: '0 !important',
          boxShadow: (theme) => theme.shadows[8],
        },
      }}
    >
      <Box
        sx={{
          px: 1.75,
          py: 1.5,
          flex: 1,
          minHeight: 0,
          overflowY: 'auto',
          overflowX: 'hidden',
          scrollbarWidth: 'none',
          msOverflowStyle: 'none',
          '&::-webkit-scrollbar': {
            width: 0,
            height: 0,
            display: 'none',
          },
          '&::-webkit-scrollbar-track': {
            background: 'transparent',
          },
          '&::-webkit-scrollbar-thumb': {
            backgroundColor: 'transparent',
          },
        }}
      >
        <Box
          sx={{
            px: 1.5,
            py: 1.5,
            borderRadius: 4,
            border: '0',
            background: 'transparent',
            boxShadow: 'none',
            mb: 1.25,
          }}
        >
          <Stack direction="row" alignItems="center" spacing={1.5}>
            <Box
              component="img"
              src={logo}
              alt="D-Hub logo"
              onError={(e) => {
                if (e.currentTarget.src !== defaultLogo) {
                  e.currentTarget.src = defaultLogo;
                }
              }}
              sx={{
                width: 72,
                height: 72,
                objectFit: 'contain',
                display: 'block',
                flexShrink: 0,
              }}
            />
            <Box sx={{ minWidth: 0, flex: 1 }}>
              <Typography variant="subtitle1" fontWeight={800} sx={{ lineHeight: 1.05 }}>
                D-Hub Admin
              </Typography>
            </Box>
          </Stack>
          <TextField
            fullWidth
            size="small"
            placeholder="Search menu, wallets, settlements..."
            sx={{
              mt: 1.5,
              '& .MuiInputBase-root': {
                color: '#d9f5f1',
                borderRadius: 999,
                backgroundColor: 'rgba(255, 255, 255, 0.03)',
              },
              '& .MuiOutlinedInput-notchedOutline': {
                borderColor: 'rgba(110, 255, 241, 0.16)',
              },
            }}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <IconSearch size={16} color="#71e7da" />
                </InputAdornment>
              ),
            }}
          />
        </Box>
        <Divider sx={{ borderColor: 'rgba(255, 255, 255, 0.06)' }} />
        <SidebarItems />
      </Box>
    </Drawer>
  );
};

export default Sidebar;






