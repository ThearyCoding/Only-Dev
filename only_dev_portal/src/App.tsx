import { Provider } from 'react-redux';
import { Toaster } from 'sonner';
import { store } from '@/app/store';
import { AppRoutes } from '@/routes/AppRoutes';

export function App() {
  return (
    <Provider store={store}>
      <AppRoutes />
      <Toaster richColors position="top-right" />
    </Provider>
  );
}

export default App;
