import React from 'react';
import {createRoot} from 'react-dom/client';
import {ApiProvider} from '../../../src/api';
import '../../../src/style.css';
import './page.css';
import {FinderEditor,siteApi} from './FinderEditor';
createRoot(document.getElementById('root')!).render(<ApiProvider value={siteApi}><FinderEditor/></ApiProvider>);
