let maintenance = {
    enabled: false,
    message: ""
};

document.addEventListener('DOMContentLoaded', function() {
    document.getElementById('maintenanceSwitch').checked = maintenance.enabled;
    document.getElementById('maintenanceMessage').value = maintenance.message;

    document.getElementById('saveMaintenanceBtn').onclick = function() {
        maintenance.enabled = document.getElementById('maintenanceSwitch').checked;
        maintenance.message = document.getElementById('maintenanceMessage').value;
        document.getElementById('maintenanceAlert').classList.remove('d-none');
        setTimeout(() => {
            document.getElementById('maintenanceAlert').classList.add('d-none');
        }, 2000);
    };
});

//
