import type React from 'react';
import { Routes, Route } from 'react-router-dom';
import { ClientLayout } from '@/components/ClientLayout';
import Home from './pages/Home';
import Pools from './pages/pools/Pools';
import PoolDetail from './pages/pools/PoolDetail';

export function App(): React.JSX.Element {
    return (
        <ClientLayout>
            <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/pools" element={<Pools />} />
                <Route path="/pools/:id" element={<PoolDetail />} />
            </Routes>
        </ClientLayout>
    );
}
