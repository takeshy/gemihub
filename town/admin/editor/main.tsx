import React from 'react';
import {createRoot} from 'react-dom/client';
import {ApiProvider} from '../../../src/api';
import {setLocaleResolver} from '../../../shared/i18n';
import '../../../src/style.css';
import './page.css';
import {FinderEditor,siteApi} from './FinderEditor';
if (document.documentElement.lang === 'en') setLocaleResolver(() => 'en');
createRoot(document.getElementById('root')!).render(<ApiProvider value={siteApi}><FinderEditor/></ApiProvider>);
