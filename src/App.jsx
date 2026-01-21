import { BrowserRouter as Router, Routes, Route, Link } from 'react-router-dom';
import DisplayScreen from './components/DisplayScreen/DisplayScreen';
import AdminPanel from './components/AdminPanel/AdminPanel';
import MobileControl from './components/MobileControl/MobileControl';
import GetQueue from './components/GetQueue/GetQueue';
import './styles/index.css';

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<DisplayScreen />} />
        <Route path="/admin" element={<AdminPanel />} />
        <Route path="/mobile" element={<MobileControl />} />
        <Route path="/get-queue" element={<GetQueue />} />
      </Routes>
    </Router>
  );
}

export default App;
