if (/\/admin$/i.test(location.pathname)) {
      var b = document.createElement('base');
      b.href = location.pathname + '/';
      document.head.appendChild(b);
    }
